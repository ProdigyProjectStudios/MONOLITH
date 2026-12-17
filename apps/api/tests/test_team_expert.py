"""Public HTTP boundaries for the specialist layer and isolated trial workspaces."""

import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

from sqlalchemy import select
from test_role_access import as_role
from test_role_access import client as role_client
from test_team import ADMIN, ROOT, advance, approve, create, load, post

from monolith import store, team_agents, team_demo
from monolith.team_expertise import evidence

client = role_client
DEMO = ROOT + "/demo"
OTHER = {"Authorization": "Bearer unit-other-admin"}


def test_memory_evaluation_and_signed_lineage(client):
    pid = create(client)
    p = advance(client, pid, "copy")
    assert p["nodes"]["position"]["state"] == "approved"
    post(
        client,
        pid,
        "expert/propose",
        step="position",
        kind="standard",
        text="Address tenants directly",
        rule="include",
        value="Dear tenant",
        share=True,
    )
    post(client, pid, "expert/decide", 403, id=1, action="approve")
    post(
        client,
        pid,
        "expert/decide",
        409,
        "approver",
        id=1,
        action="approve",
        revision=p["revision"],
    )
    post(client, pid, "expert/decide", role="approver", id=1, action="approve")
    p = load(client, pid)
    node = p["nodes"]["position"]
    assert node["state"] == "review" and node["versions"][0]["decision"] == "approved"
    assert node["versions"][-1]["quality"][-1]["passed"] is False
    assert p["nodes"]["copy"]["state"] == "pending"
    assert p["nodes"]["seo"]["state"] == "approved"
    post(
        client,
        pid,
        "review",
        409,
        "approver",
        step="position",
        decision="approve",
        version=2,
    )
    post(
        client,
        pid,
        "edit",
        step="position",
        text="Dear tenant, get advice on your rental today.",
    )
    approve(client, pid, "position")
    post(client, pid, "run", step="copy")
    p = load(client, pid)
    assert p["nodes"]["copy"]["versions"][-1]["guidance"] == [1]
    assert (
        team_agents.context(p, "copy")["reviewed_guidance"][0]["value"] == "Dear tenant"
    )
    refs = {r["ref"] for r in evidence(p, "copy")}
    assert {"position.3", "source.brief.1", "memory.1", "brand.1", "seo.1"} <= refs
    assert "position.1" not in refs
    post(client, pid, "expert/decide", role="approver", id=1, action="retire")
    p = load(client, pid)
    assert not team_agents.context(p, "copy")["reviewed_guidance"]
    assert p["nodes"]["copy"]["state"] == "pending"
    assert "position.3" not in {r["ref"] for r in evidence(p, "copy")}


def test_guidance_validation_and_conversation(client):
    pid = create(client)
    url = f"{ROOT}/projects/{pid}/expert/scope"
    post(
        client,
        pid,
        "expert/propose",
        422,
        step="qa",
        kind="standard",
        text="Audit",
        rule="each",
        value="a",
    )
    post(
        client,
        pid,
        "expert/propose",
        422,
        step="scope",
        kind="standard",
        text="Audit",
        rule="length",
        value="0",
    )
    post(
        client,
        pid,
        "expert/propose",
        step="scope",
        kind="correction",
        text="Use RenterHelp",
    )
    post(client, pid, "expert/decide", role="approver", id=1, action="reject")
    ask = {"step": "scope", "question": "Who needs advice?", "cursor": ""}
    post(client, pid, "expert/ask", 403, "viewer", **ask)
    post(client, pid, "expert/ask", 403, **ask, provider="agent")
    result = post(client, pid, "expert/ask", **ask)
    assert result["turns"][0]["citations"][0]["ref"] == "source.brief.1"
    assert client.get(url + "?revision=3", headers=OTHER).status_code == 404
    assert client.get(url + "?revision=2", headers=ADMIN).status_code == 409
    post(client, pid, "expert/ask", 409, **ask)
    more = post(
        client,
        pid,
        "expert/ask",
        step="scope",
        question="Explain that",
        cursor=result["cursor"],
    )
    assert more["turns"][-1]["citations"][0]["ref"] == "source.brief.1"
    post(client, pid, "run", step="scope")
    result = post(
        client,
        pid,
        "expert/ask",
        step="scope",
        question="Explain that",
        cursor=more["cursor"],
    )
    assert not result["turns"][-1]["citations"]
    assert "RenterHelp" not in str(result)
    assert (
        client.get(url + "?revision=5", headers=as_role("viewer")).json()["turns"]
        == result["turns"]
    )
    post(client, pid, "expert/clear", 403, step="scope", cursor=result["cursor"])
    post(
        client, pid, "expert/clear", role="admin", step="scope", cursor=result["cursor"]
    )
    assert not client.get(url + "?revision=5", headers=ADMIN).json()["turns"]


def test_model_rejects_bad_citations_and_stale_answers(client, monkeypatch):
    pid = create(client)
    monkeypatch.setattr(team_agents, "model_available", lambda: True)
    calls = []

    async def complete(self, step, payload, instruction):
        calls.append(payload)
        if len(calls) == 1:
            return '{"answer":"bad","refs":["source.brief.8"]}'
        if len(calls) == 2:
            await asyncio.to_thread(
                post,
                client,
                pid,
                "expert/propose",
                step=step,
                kind="method",
                text="New process",
            )
        return '{"answer":"Check renters","refs":["source.brief.1"]}'

    monkeypatch.setattr(team_agents.AgentProvider, "complete", complete)
    for code in (502, 409, 200):
        result = post(
            client,
            pid,
            "expert/ask",
            code,
            "admin",
            provider="agent",
            step="scope",
            cursor="",
            question="Audience?",
        )
    assert len(result["turns"]) == 1
    assert result["turns"][0]["answer"] == "Check renters"
    assert len(calls) == 3


def test_replit_managed_provider_is_opt_in_and_admin_only(client, monkeypatch):
    monkeypatch.setenv("AI_INTEGRATIONS_OPENAI_API_KEY", "unit-managed-credential")
    monkeypatch.setenv(
        "AI_INTEGRATIONS_OPENAI_BASE_URL", "http://localhost:1106/modelfarm/openai"
    )
    pid = create(client)
    ask = {"step": "scope", "cursor": "", "question": "Who is the audience?"}
    # A managed credential alone never enables model calls.
    assert not team_agents.model_available()
    post(client, pid, "expert/ask", 409, "admin", provider="agent", **ask)
    post(client, pid, "run", 409, "admin", provider="agent")
    monkeypatch.setenv("MONOLITH_TEAM_AI", "1")
    assert not team_agents.model_available()
    monkeypatch.setenv("MONOLITH_MODEL_CALLS_ENABLED", "1")
    assert team_agents.model_available()
    calls = []

    async def complete(self, step, payload, instruction):
        calls.append(step)
        if "question" in payload:
            return '{"answer":"Renters seeking advice","refs":["source.brief.1"]}'
        return "Synthetic scope draft · confirm audience and deliverables."

    monkeypatch.setattr(team_agents.AgentProvider, "complete", complete)
    for role in ("analyst", "approver", "viewer"):
        post(client, pid, "expert/ask", 403, role, provider="agent", **ask)
        post(client, pid, "run", 403, role, provider="agent")
    assert not calls
    turns = post(client, pid, "expert/ask", 200, "admin", provider="agent", **ask)
    assert turns["turns"][-1]["provider"] == "agent" and calls == ["scope"]
    post(client, pid, "run", 200, "admin", provider="agent", step="scope")
    node = load(client, pid)["nodes"]["scope"]
    # A model draft is saved for human review, never approved by generation.
    assert node["state"] == "review"
    assert node["versions"][-1]["provider"] == "agent"
    assert "decision" not in node["versions"][-1]
    assert calls == ["scope", "scope"]


def invite(c):
    response = c.post(DEMO + "/invitations", headers=ADMIN, json={"label": "Workshop"})
    response.raise_for_status()
    return response.json()


def redeem(c, invitation):
    return c.post(
        DEMO + "/redeem", headers={"Authorization": "Invite " + invitation["code"]}
    )


def test_invitation_scope_revocation_and_race(client):
    pid = create(client)
    for hdr in [
        as_role("analyst"),
        as_role("approver"),
        as_role("viewer"),
        {"Authorization": "Bearer unit-old-token"},
    ]:
        assert (
            client.post(
                DEMO + "/invitations", headers=hdr, json={"label": "Demo"}
            ).status_code
            == 403
        )
    i = invite(client)
    assert i["code"] not in client.get(DEMO + "/invitations", headers=ADMIN).text
    assert client.get(DEMO + "/invitations", headers=OTHER).json() == []
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: redeem(client, i), range(2)))
    assert sorted(r.status_code for r in results) == [200, 401]
    active = next(r for r in results if r.is_success)
    assert "no-store" in active.headers["cache-control"]
    guest = {"Authorization": "Bearer " + active.json()["token"]}
    assert client.get(DEMO + "/session", headers=guest).status_code == 200
    workspace = client.get(ROOT, headers=guest).json()
    assert len(workspace["projects"]) == 1 and not workspace["ai"]
    project = workspace["projects"][0]
    assert project["id"] != pid
    assert (
        client.get(
            f"{ROOT}/projects/{pid}/expert/brand?revision=1", headers=guest
        ).status_code
        == 404
    )
    for path in [
        "/api/workspace",
        "/api/records",
        ROOT + "/connections",
        DEMO + "/invitations",
    ]:
        assert client.get(path, headers=guest).status_code == 403
    url = ROOT + "/projects/" + project["id"]
    assert client.post(url + "/proposals", headers=guest).status_code == 403
    assert (
        client.post(
            url + "/run", headers=guest, json={"revision": 1, "provider": "agent"}
        ).status_code
        == 403
    )
    assert client.post(url + "/run", headers=guest, json={"revision": 1}).is_success
    assert len(client.get(ROOT, headers=ADMIN).json()["projects"]) == 1
    other = {
        "Authorization": "Bearer " + redeem(client, invite(client)).json()["token"]
    }
    assert (
        client.get(url + "/expert/brand?revision=3", headers=other).status_code == 404
    )
    revoke = DEMO + "/invitations/" + i["id"] + "/revoke"
    assert client.post(revoke, headers=OTHER).status_code == 404
    assert client.post(revoke, headers=ADMIN).is_success
    assert client.get(ROOT, headers=guest).status_code == 401
    assert client.get(ROOT, headers=other).status_code == 200
    assert client.post(DEMO + "/leave", headers=other).is_success
    assert client.get(ROOT, headers=other).status_code == 401
    team_demo.prune_guests()
    with store.engine.connect() as c:
        assert not c.scalar(
            select(store.records.c.id).where(
                store.records.c.tenant == workspace["tenant"]
            )
        )
    assert load(client, pid)["name"] == "Elm"


def test_expiry_from_issue_and_secret_storage(client, monkeypatch):
    i = invite(client)
    unused = invite(client)
    expires = datetime.fromisoformat(i["expires"])
    assert expires - datetime.fromisoformat(i["created"]) == timedelta(hours=24)
    monkeypatch.setattr(team_demo, "clock", lambda: expires - timedelta(seconds=1))
    response = redeem(client, i).json()
    assert response["expires"] == i["expires"]
    guest = {"Authorization": "Bearer " + response["token"]}
    with store.engine.connect() as c:
        data = str(
            c.execute(
                select(store.records.c.payload).where(
                    store.records.c.kind == "team/invitation"
                )
            ).all()
        )
        assert (
            i["code"].split(".")[1] not in data
            and response["token"].split(".")[1] not in data
        )
    assert client.get(ROOT, headers=guest).status_code == 200
    monkeypatch.setattr(team_demo, "clock", lambda: expires)
    assert client.get(ROOT, headers=guest).status_code == 401
    monkeypatch.setattr(team_demo, "clock", lambda: expires + timedelta(days=1))
    assert redeem(client, unused).status_code == 401
    assert all(
        r["status"] == "expired"
        for r in client.get(DEMO + "/invitations", headers=ADMIN).json()
    )


def test_reviewer_defined_checks_apply_to_system_work(client):
    pid = create(client)
    post(
        client,
        pid,
        "expert/propose",
        step="cost",
        kind="standard",
        text="Confirm revision allowance",
        rule="confirm",
    )
    post(client, pid, "expert/decide", role="approver", id=1, action="approve")
    p = advance(client, pid, "cost")
    version = p["nodes"]["cost"]["versions"][-1]
    assert version["review_standards"] == [
        {"id": 1, "label": "Confirm revision allowance"}
    ]
    post(
        client,
        pid,
        "review",
        422,
        "approver",
        step="cost",
        decision="approve",
        version=1,
    )
    approve(client, pid, "cost", checks=["standard:1"])
    result = post(
        client,
        pid,
        "expert/ask",
        step="cost",
        cursor="",
        question="Which quality checks?",
    )
    assert "Confirmed · Confirm revision allowance" in result["turns"][0]["answer"]


def test_review_signals_and_correction_lineage(client):
    pid = create(client)
    post(client,pid,"run")
    post(client,pid,"review",role="approver",step="brand",decision="reject",version=1,
         note="Use direct language and name the audience.")
    correction = dict(step="brand",kind="correction",share=True,
                      text="Name the audience in plain language.")
    post(client,pid,"expert/propose",422,feedback_version=3,**correction)
    post(client,pid,"expert/propose",feedback_version=1,**correction)
    post(client,pid,"expert/propose",409,feedback_version=1,**correction)
    post(client,pid,"expert/decide",role="approver",id=1,action="approve")
    post(client,pid,"edit",step="brand",text="Renters looking for local advice")
    def signals(step):
        url = f"{ROOT}/projects/{pid}/expert/{step}?revision={load(client,pid)['revision']}"
        assert client.get(url, headers=OTHER).status_code == 404
        return client.get(url,headers=ADMIN).json()["signals"]
    summary = signals("brand")
    assert summary["first_pass"] == 0 and summary["reviewed"] == 1
    assert summary["comparable"] == 1 and not summary["changes"][0]["passed"]
    assert summary["downstream"][0]["step"] == "position"
    assert signals("position")["basis"] == "Awaiting signed inputs"
    approve(client,pid,"brand")
    pos = signals("position")
    assert any(r["kind"]=="memory" and r["step"]=="brand" for r in pos["records"])
    assert any(d["step"]=="brand" and d["signed"] for d in pos["inputs"])


def test_correction_trace_requires_active_guidance_and_current_versions(client):
    pid = create(client)
    post(client, pid, "run")
    post(client, pid, "review", role="approver", step="brand", decision="reject",
         version=1, note="Address first time visitors.")
    post(client, pid, "expert/propose", step="brand", kind="correction",
         feedback_version=1, share=True, text="Use a direct invitation.")

    def trail(step="brand"):
        url = f"{ROOT}/projects/{pid}/expert/{step}?revision={load(client, pid)['revision']}"
        return client.get(url, headers=ADMIN).json()["signals"]["corrections"]

    assert trail() == []
    post(client, pid, "expert/decide", role="approver", id=1, action="approve")
    item, = trail()
    assert item["source"] == 1
    assert item["targets"][0] == {
        "step": "brand", "version": 2, "state": "review", "unchanged": True
    }
    assert not trail("scope")
    assert trail("position")[0]["targets"][1]["state"] == "waiting"
    post(client, pid, "edit", step="brand", text="Voice · Meet your local team.")
    approve(client, pid, "brand")
    assert trail()[0]["targets"][0] == {
        "step": "brand", "version": 3, "state": "approved", "unchanged": False
    }
    advance(client, pid, "position")
    assert trail("position")[0]["targets"][1]["version"] == 1
    post(client, pid, "edit", step="brand", text="Voice · Come and meet the team.")
    assert trail("position")[0]["targets"][1]["version"] is None
    post(client, pid, "expert/decide", role="approver", id=1, action="retire")
    assert trail("position") == []


def test_decision_trend_is_chronological_aggregate_and_ignores_rereview():
    from monolith.team_expertise import first_reviews

    def project(i, decision):
        versions = [
            {"text": "Draft", "decision": "superseded"},
            {"text": "Private text", "decision": decision, "until": f"2026-03-{i:02}"},
            {"decision": "approved", "until": "2026-04-01"},
        ]
        return {"nodes": {"copy": {"versions": versions}}}

    projects = [project(i, "rejected" if i <= 4 else "approved") for i in range(7, 0, -1)]
    assert first_reviews(projects[:5], "copy")["trend"] is None
    projects.append({"nodes": {"copy": {"versions": [{"decision": "approved"}]}}})
    projects.append({"nodes": {"copy": {"versions": [{"decision": "superseded"}]}}})
    assert first_reviews(projects, "copy") == {
        "first_pass": 4, "reviewed": 8, "dated": 7,
        "trend": {"size": 3, "earlier": 0, "recent": 3},
    }
