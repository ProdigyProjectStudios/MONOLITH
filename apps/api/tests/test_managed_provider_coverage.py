"""Platform-wide coverage of the Replit-managed OpenAI connection.

Every model-enabled path in the API is exercised end to end through the real
`live_receipts.connection()` boundary with a Replit-managed credential. The only
substitute is the HTTP transport: a synthetic Responses endpoint records each
request, so no socket, provider account or paid call is involved.

Paths covered:
- Studio investigations (`investigator.investigate`, live mode)
- Studio analysis with AI (`intelligence.assess`)
- Team drafts (`team_agents.AgentProvider.draft` via POST /run)
- Expert discussions (`team_agents.AgentProvider.complete` via POST /expert/ask)
- Rehearsal suggestions (`agency_model`), which stay loopback-only

The public browser demo has no API path at all. The server demo and guest
invitations are checked below with every switch on and a managed credential set.
"""

import asyncio
import json

import httpx
import pytest
from fastapi.testclient import TestClient
from monolith import live_receipts, store, team_agents
from monolith.core import analyse
from monolith.main import app
from monolith.mining import mine
from monolith.seed import make_seed
from sqlalchemy import create_engine
from test_provider_contract import ResponsesReplay
from test_role_access import as_role
from test_role_access import client as role_client
from test_team import ADMIN, ROOT, create, load, post

client = role_client

MANAGED_KEY = "unit-managed-credential"
MANAGED_BASE = "http://localhost:1106/modelfarm/openai"
MODEL = "fixture-model"


class ManagedEndpoint:
    """Synthetic Responses endpoint standing in for the Replit-managed proxy."""

    def __init__(self):
        self.requests = []
        self.reply = None

    async def __call__(self, request):
        # The managed key must only ever travel to the managed endpoint.
        assert str(request.url) == MANAGED_BASE + "/responses"
        assert request.headers["authorization"] == "Bearer " + MANAGED_KEY
        body = json.loads(request.content)
        assert body["store"] is False and body["model"] == MODEL
        self.requests.append(body)
        if self.reply is None:
            raise AssertionError("Unexpected model request")
        return await self.reply(request, body)


def message(body, text, n):
    return httpx.Response(
        200,
        headers={"x-request-id": f"req_managed_{n:03}"},
        json={
            "id": f"resp_managed_{n:03}",
            "object": "response",
            "created_at": 1,
            "status": "completed",
            "model": body["model"],
            "parallel_tool_calls": False,
            "tools": body.get("tools", []),
            "tool_choice": "auto",
            "output": [
                {
                    "type": "message",
                    "role": "assistant",
                    "id": f"msg_managed_{n:03}",
                    "status": "completed",
                    "content": [
                        {"type": "output_text", "text": text, "annotations": []}
                    ],
                }
            ],
            "usage": {
                "input_tokens": 20,
                "input_tokens_details": {"cached_tokens": 0},
                "output_tokens": 10,
                "output_tokens_details": {"reasoning_tokens": 0},
                "total_tokens": 30,
            },
        },
    )


@pytest.fixture
def managed(monkeypatch, tmp_path, request):
    from monolith import inference

    if "client" not in request.fixturenames:
        engine = create_engine(f"sqlite:///{tmp_path}/transport.db")
        monkeypatch.setattr(store, "engine", engine)
        store.init()
        request.addfinalizer(engine.dispose)
    # This HTTP fixture replays an entire investigation (>20 requests).
    # No production setting can increase the historical validation limit.
    monkeypatch.setattr(inference, "VALIDATION_LIMIT", 128)
    monkeypatch.setenv("MONOLITH_VALIDATION_CALL_LIMIT", "128")
    monkeypatch.setenv("MONOLITH_VALIDATION_PRIOR_CALLS", "0")
    monkeypatch.setenv("MONOLITH_INFERENCE_BUDGET_USD", "500")
    monkeypatch.setenv("MONOLITH_INPUT_TOKENS_PER_CALL", "500000")
    monkeypatch.setenv("MONOLITH_INFERENCE_WORKFLOWS", ",".join(inference.WORKFLOWS))
    for name in (
        "OPENAI_API_KEY",
        "OPENAI_API_KEY_FILE",
        "OPENAI_BASE_URL",
        "MONOLITH_TEAM_AI",
        "MONOLITH_AGENCY_LOCAL_MODEL",
        "OPENAI_MAX_CALLS_PER_RUN",
        "OPENAI_MAX_OUTPUT_TOKENS_PER_RUN",
        "OPENAI_MAX_OUTPUT_TOKENS_PER_CALL",
        "OPENAI_MODEL_PRICING_JSON",
    ):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("MONOLITH_MODEL_CALLS_ENABLED", "0")
    monkeypatch.setenv("AI_INTEGRATIONS_OPENAI_API_KEY", MANAGED_KEY)
    monkeypatch.setenv("AI_INTEGRATIONS_OPENAI_BASE_URL", MANAGED_BASE)
    monkeypatch.setenv("OPENAI_MODEL", MODEL)
    monkeypatch.setenv("OPENAI_MODEL_PRICING_JSON", json.dumps({
        MODEL: {"input_per_million_usd": 1, "output_per_million_usd": 4}
    }))
    endpoint = ManagedEndpoint()
    # Replace only the socket layer; connection(), the bounded provider and the SDK stay real.
    monkeypatch.setattr(
        live_receipts,
        "DefaultAsyncHttpxClient",
        lambda **kw: httpx.AsyncClient(
            transport=httpx.MockTransport(endpoint), **kw
        ),
    )
    return endpoint


def enable(monkeypatch, team=False):
    monkeypatch.setenv("MONOLITH_MODEL_CALLS_ENABLED", "1")
    if team:
        monkeypatch.setenv("MONOLITH_TEAM_AI", "1")


def test_studio_investigation_uses_managed_connection(managed, monkeypatch):
    from monolith import investigator
    from monolith.portable_investigation import STAGES, InvestigationError

    data = make_seed()
    # Off by default: a managed credential alone never starts a live investigation.
    with pytest.raises(InvestigationError, match="server-side OpenAI key"):
        asyncio.run(investigator.investigate(data, analyse(data), lambda *e: None, live=True))
    assert not managed.requests

    enable(monkeypatch)
    replay = ResponsesReplay()

    async def forward(request, body):
        # Re-address the verified managed request to the shared protocol replay.
        return await replay(
            httpx.Request(
                "POST",
                "https://responses-fixture.invalid/v1/responses",
                content=request.content,
                headers={"content-type": "application/json"},
            )
        )

    managed.reply = forward
    events = []
    result = asyncio.run(
        investigator.investigate(
            data, analyse(data), lambda *e: events.append(e), live=True
        )
    )
    assert result["verified"] and set(result["stages"]) == set(STAGES)
    rows = [p for k, s, p in events if k == "model_call"]
    assert len(rows) == replay.n == len(managed.requests) > 0
    for row in rows:
        assert row["provider"] == "openai"
        assert row["provider_endpoint"] == "http://localhost:1106"
        assert MANAGED_KEY not in json.dumps(row)


def test_studio_analysis_uses_managed_connection(managed, monkeypatch):
    from monolith.intelligence import assess
    from monolith.portable_investigation import InvestigationError

    data = make_seed()
    report = mine(data, analyse(data, 30))
    assert any(r["evidence"] for r in report["recommendations"])
    with pytest.raises(InvestigationError, match="disabled"):
        asyncio.run(assess(data, report))
    assert not managed.requests

    enable(monkeypatch)

    async def specialist(request, body):
        n = len(managed.requests)
        assert {t["name"] for t in body["tools"]} == {
            "read_evidence",
            "inspect_candidate",
        }
        turn = body["input"]
        returned = [i for i in turn if i.get("type") == "function_call_output"]
        prompt = json.loads(
            next(i for i in turn if i.get("role") == "user")["content"]
        )
        cited = prompt["candidates"][0]["evidence"][0]
        if not returned:
            item = {
                "type": "function_call",
                "id": f"fc_managed_{n:03}",
                "call_id": f"call_managed_{n:03}",
                "status": "completed",
                "name": "read_evidence",
                "arguments": json.dumps({"evidence_id": cited}),
            }
            response = message(body, "", n)
            payload = response.json()
            payload["output"] = [item]
            return httpx.Response(200, json=payload)
        finding = {
            "statement": "Synthetic finding grounded in one record.",
            "evidence": [cited],
            "limitation": "Synthetic provider output.",
        }
        return message(body, json.dumps(finding), n)

    managed.reply = specialist
    result = asyncio.run(assess(data, report))
    assert result["engine"] == "OpenAI Agents SDK"
    # Five read-only specialists, each one tool turn plus one answer.
    assert len(managed.requests) == 10
    assert all(t.get("finding") for t in result["traces"][:5])


def test_team_draft_uses_managed_connection_once_without_tools(
    client, managed, monkeypatch
):
    pid = create(client)
    # Off by default, then still off with only one of the two switches.
    post(client, pid, "run", 409, "admin", provider="agent", step="scope")
    enable(monkeypatch)
    post(client, pid, "run", 409, "admin", provider="agent", step="scope")
    monkeypatch.setenv("MONOLITH_TEAM_AI", "1")
    assert client.get(ROOT, headers=ADMIN).json()["ai"]
    for role in ("analyst", "approver", "viewer"):
        assert not client.get(ROOT, headers=as_role(role)).json()["ai"]
        post(client, pid, "run", 403, role, provider="agent", step="scope")
    assert not managed.requests

    async def fail(request, body):
        return httpx.Response(500, json={"error": {"message": "Synthetic outage"}})

    managed.reply = fail
    post(client, pid, "run", 200, "admin", provider="agent", step="scope")
    node = load(client, pid)["nodes"]["scope"]
    # A failed attempt is recoverable and was a single request: no retries.
    assert node["state"] == "failed" and len(managed.requests) == 1

    async def draft(request, body):
        return message(body, "Synthetic scope draft · confirm audience and pages.", 2)

    managed.reply = draft
    post(client, pid, "run", 200, "admin", provider="agent", retry="scope")
    assert len(managed.requests) == 2
    for body in managed.requests:
        assert not body.get("tools")
        assert body["max_output_tokens"] <= 2500
    node = load(client, pid)["nodes"]["scope"]
    assert node["state"] == "review"
    assert node["versions"][-1]["provider"] == "agent"
    assert "decision" not in node["versions"][-1]


def test_expert_discussion_uses_managed_connection(client, managed, monkeypatch):
    pid = create(client)
    ask = {"step": "scope", "cursor": "", "question": "Who is the audience?"}
    post(client, pid, "expert/ask", 409, "admin", provider="agent", **ask)
    enable(monkeypatch, team=True)
    for role in ("analyst", "approver", "viewer"):
        post(client, pid, "expert/ask", 403, role, provider="agent", **ask)
    assert not managed.requests

    async def answer(request, body):
        assert not body.get("tools")
        payload = json.loads(
            next(i for i in body["input"] if i.get("role") == "user")["content"]
        )
        ref = payload["records"][0]["ref"]
        return message(
            body, json.dumps({"answer": "Renters seeking advice.", "refs": [ref]}), 1
        )

    managed.reply = answer
    result = post(client, pid, "expert/ask", 200, "admin", provider="agent", **ask)
    assert result["turns"][-1]["provider"] == "agent"
    assert result["turns"][-1]["answer"] == "Renters seeking advice."
    assert len(managed.requests) == 1


def test_rehearsal_suggestions_never_use_the_managed_connection(
    client, managed, monkeypatch
):
    from monolith import agency_model

    enable(monkeypatch)
    monkeypatch.setenv("MONOLITH_AGENCY_LOCAL_MODEL", "1")
    # Even a loopback base URL cannot pull the managed key into the local sandbox.
    monkeypatch.setenv("OPENAI_BASE_URL", "http://127.0.0.1:9922/v1")
    assert not agency_model.available()
    admin = as_role("admin")
    assert not client.get("/api/workspace", headers=admin).json()["agency_model"]
    data = {"output": "position", "discovery": "Fictional practice", "brand": "Calm"}
    assert client.post("/api/agency/suggestion", headers=admin, json=data).status_code == 409
    assert not managed.requests


def test_guest_invitations_cannot_reach_the_model(client, managed, monkeypatch):
    enable(monkeypatch, team=True)
    invite = client.post(ROOT + "/demo/invitations", headers=ADMIN, json={"label": "Trial"})
    invite.raise_for_status()
    redeemed = client.post(
        ROOT + "/demo/redeem",
        headers={"Authorization": "Invite " + invite.json()["code"]},
    )
    guest = {"Authorization": "Bearer " + redeemed.json()["token"]}
    workspace = client.get(ROOT, headers=guest).json()
    assert not workspace["ai"]
    url = ROOT + "/projects/" + workspace["projects"][0]["id"]
    rev = workspace["projects"][0]["revision"]
    assert client.post(url + "/run", headers=guest, json={"revision": rev, "provider": "agent"}).status_code == 403
    ask = {"revision": rev, "step": "scope", "cursor": "", "question": "Audience?", "provider": "agent"}
    assert client.post(url + "/expert/ask", headers=guest, json=ask).status_code == 403
    for path, body in (
        ("/api/analysis", {"use_ai": True}),
        ("/api/investigations", {"mode": "live"}),
        ("/api/agency/suggestion", {"output": "position", "discovery": "Fictional practice", "brand": "Calm"}),
    ):
        assert client.post(path, headers=guest, json=body).status_code == 403
    assert not managed.requests


def test_server_demo_cannot_reach_the_model(tmp_path, managed, monkeypatch):
    monkeypatch.setenv("MONOLITH_TEAM_DEMO", "1")
    monkeypatch.delenv("TENANT_IDENTITIES", raising=False)
    monkeypatch.delenv("TENANT_TOKENS", raising=False)
    monkeypatch.setenv("MONOLITH_ENV", "development")
    monkeypatch.setenv("MONOLITH_RATE_LIMIT_PER_MINUTE", "0")
    monkeypatch.delenv("REDIS_URL", raising=False)
    enable(monkeypatch, team=True)
    engine = create_engine(f"sqlite:///{tmp_path}/demo.db")
    monkeypatch.setattr(store, "engine", engine)
    with TestClient(app) as c:
        assert not c.get("/api/workspace").json()["ai"]
        r = c.post(
            ROOT + "/projects",
            files={"files": ("brief.txt", b"Make it easier for renters to find advice.")},
            data={"name": "Elm", "owner": "Cam", "pages": "Home,Contact", "deadline": "2030-04-04"},
        )
        r.raise_for_status()
        pid = r.json()["id"]
        team = c.get(ROOT).json()
        assert not team["ai"]
        rev = next(p for p in team["projects"] if p["id"] == pid)["revision"]
        url = ROOT + "/projects/" + pid
        assert c.post(url + "/run", json={"revision": rev, "provider": "agent"}).status_code == 401
        ask = {"revision": rev, "step": "scope", "cursor": "", "question": "Audience?", "provider": "agent"}
        assert c.post(url + "/expert/ask", json=ask).status_code == 401
        for path, body in (
            ("/api/analysis", {"use_ai": True}),
            ("/api/investigations", {"mode": "live"}),
            ("/api/agency/suggestion", {"output": "position", "discovery": "Fictional practice", "brand": "Calm"}),
        ):
            assert c.post(path, json=body).status_code == 401
        # The deterministic local path still works in the server demo.
        assert c.post(url + "/run", json={"revision": rev}).is_success
    engine.dispose()
    assert not managed.requests


def test_operations_advice_is_bounded_and_aggregate_only(client,managed,monkeypatch):
    header=as_role("admin")
    report=client.get("/api/solutions",headers=header).json()
    signal=report["signals"][0]
    payload=dict(days=30,fingerprint=report["fingerprint"],signal=signal["id"],lens="Engineering",confirm=True)
    def ask(role="admin",**kwargs):
        return client.post("/api/solutions/advice",headers=as_role(role),json={**payload,**kwargs})
    assert ask().status_code==403
    enable(monkeypatch)
    assert ask("analyst").status_code==403 and ask(confirm=False).status_code==403
    assert ask(fingerprint="0"*16).status_code==409
    assert not managed.requests
    refs=["duration"]
    async def reply(request,body):
        assert not body.get("tools")
        for value in (signal["start"],signal["end"],signal["proof"][0]["start"]["case"],signal["proof"][0]["end"]["id"]):
            assert value not in json.dumps(body)
        return message(body,json.dumps(dict(hypothesis="Check batching",test="Compare daily windows",caution="Check holidays",references=refs)),1)
    managed.reply=reply
    result=ask()
    assert result.status_code==200 and result.json()["sources"]["duration"]["median_hours"]==signal["median"]
    refs[0]="not-a-source"
    assert ask().status_code==502
    assert len(managed.requests)==2


def test_http_denial_and_malformed_usage_keep_attempts(client, managed, monkeypatch):
    from monolith import inference

    header = as_role("admin")
    report = client.get("/api/solutions", headers=header).json()
    payload = dict(days=30, fingerprint=report["fingerprint"],
                   signal=report["signals"][0]["id"], lens="Engineering", confirm=True)
    def ask():
        return client.post("/api/solutions/advice", headers=header, json=payload)

    enable(monkeypatch, team=True)
    monkeypatch.setenv("MONOLITH_INFERENCE_WORKFLOWS", "draft,expert")
    assert ask().status_code == 502 and not managed.requests
    monkeypatch.setenv("MONOLITH_INFERENCE_WORKFLOWS", "operations")
    async def timeout(request, body):
        raise httpx.ReadTimeout("private provider details", request=request)

    managed.reply = timeout
    assert ask().status_code == 502
    assert len(managed.requests) == 1
    row, = inference.status()["receipts"].values()
    assert row["workflow"] == "operations" and row["status"] == "held"
    assert row["calls"] == 1 and row["micro_usd"] > 0
    assert "private" not in json.dumps(row)

    async def broken(request, body):
        return message(body, "not json", 1)
    managed.reply = broken
    assert ask().status_code == 502
    assert len(managed.requests)==2
    measured = list(inference.status()["receipts"].values())[-1]
    assert measured["status"]=="reconciled" and measured["micro_usd"]==60
    assert not any(x in json.dumps(measured) for x in (MANAGED_KEY, "not json", "Engineering"))
