"""Cross-device, role, retry and commercial invariants. No live accounts."""

import io
import json
import shutil
import zipfile
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest
from cryptography.fernet import Fernet
from monolith import store, team_agents
from monolith import team_connectors as connectors
from sqlalchemy import select
from test_role_access import as_role
from test_role_access import client as role_client

client = role_client

ROOT = "/api/team"
ADMIN = as_role("admin")


def create(c, name="Elm", after=""):
    r = c.post(
        ROOT + "/projects",
        headers=as_role("analyst"),
        files={"files": ("brief.txt", b"Make it easier for renters to find advice.")},
        data={
            "name": name,
            "owner": "Cam",
            "pages": "Home,Contact",
            "deadline": "2030-04-04",
            "after": after,
        },
    )
    r.raise_for_status()
    return r.json()["id"]


def snapshot(c):
    r = c.get(ROOT, headers=as_role("viewer"))
    r.raise_for_status()
    return r.json()


def load(c, pid):
    return next(p for p in snapshot(c)["projects"] if p["id"] == pid)


def post(c, pid, path, status=200, role="analyst", **payload):
    payload.setdefault("revision", load(c, pid)["revision"])
    r = c.post(
        ROOT + "/projects/" + pid + "/" + path, json=payload, headers=as_role(role)
    )
    assert r.status_code == status, (path, status, r.text)
    return r.json()


def approve(c, pid, k, **kw):
    node = load(c, pid)["nodes"][k]
    post(
        c,
        pid,
        "review",
        role="approver",
        step=k,
        version=len(node["versions"]),
        decision="approve",
        **kw,
    )


def advance(c, pid, until):
    for _ in range(16):
        p = load(c, pid)
        if p["nodes"][until]["state"] == "review":
            return p
        for k, n in p["nodes"].items():
            if n["state"] == "review":
                approve(c, pid, k)
        post(c, pid, "run")
    pytest.fail("No progress")


def test_boundaries_and_stale_changes(client):
    pid = create(client)
    assert client.get(ROOT).status_code == 401
    assert (
        client.get(ROOT, headers={"Authorization": "Bearer unit-old-token"}).status_code
        == 403
    )
    other = {"Authorization": "Bearer unit-other-admin"}
    assert client.get(ROOT, headers=other).json()["projects"] == []
    path = ROOT + "/projects/" + pid
    file = load(client, pid)["sources"]["brief"][0]["files"][0]["id"]
    assert client.get(path + "/files/" + file, headers=other).status_code == 404
    assert client.get(path + "/files/" + file, headers=ADMIN).content.startswith(
        b"Make"
    )
    assert (
        client.post(path + "/run", json={"revision": 1}, headers=other).status_code
        == 404
    )
    post(client, pid, "run", 403, "viewer")
    post(client, pid, "run", 403, provider="agent")
    post(client, pid, "run", 409, "admin", provider="agent")
    assert set(post(client, pid, "run")["steps"]) == {"scope", "brand"}
    post(client, pid, "run", 409, revision=1)
    post(client, pid, "review", 403, step="scope", version=1, decision="approve")
    post(
        client,
        pid,
        "review",
        409,
        "approver",
        step="scope",
        version=2,
        decision="approve",
    )
    post(
        client,
        pid,
        "review",
        role="approver",
        step="scope",
        version=1,
        decision="reject",
        note="Revise",
    )
    post(client, pid, "run", retry="scope")
    scope = load(client, pid)["nodes"]["scope"]
    assert scope["versions"][0]["note"] == "Revise" and scope["attempts"] == 2


def test_selective_regeneration_and_failures(client, monkeypatch):
    pid = create(client)
    original = team_agents.generate

    async def broken(p, k, provider):
        if k == "brand":
            raise RuntimeError("secret details")
        return await original(p, k, provider)

    monkeypatch.setattr(team_agents, "generate", broken)
    post(client, pid, "run")
    assert load(client, pid)["nodes"]["brand"]["state"] == "failed"
    assert "secret details" not in json.dumps(load(client, pid))
    monkeypatch.setattr(team_agents, "generate", original)
    post(client, pid, "run", retry="brand")
    p = advance(client, pid, "build")
    assert p["nodes"]["brand"]["attempts"] == 2
    post(client, pid, "edit", step="position", text="A clearer route for tenants.")
    p = load(client, pid)
    assert p["nodes"]["position"]["state"] == "review"
    for k in ("brand", "scope", "cost", "map", "seo"):
        assert p["nodes"][k]["state"] == "approved"
    for k in ("creative", "copy", "build"):
        assert p["nodes"][k]["state"] == "pending"
    assert p["nodes"]["build"]["versions"][-1]["decision"] == "superseded"
    r = client.post(
        ROOT + "/projects/" + pid + "/sources",
        headers=ADMIN,
        files={"files": ("terms.md", b"Tenant law")},
        data={"revision": p["revision"], "category": "seo"},
    )
    r.raise_for_status()
    assert load(client, pid)["nodes"]["seo"]["state"] == "pending"


def test_pool_and_cross_project_dependency(client):
    a = create(client)
    b = create(client, "West", a)
    cfg = {"revision": 0, "people": {"Sam": 3, "Kim": 4}, "review_days": 2}
    assert (
        client.post(
            ROOT + "/capacity", headers=as_role("analyst"), json=cfg
        ).status_code
        == 403
    )
    client.post(ROOT + "/capacity", headers=ADMIN, json=cfg).raise_for_status()
    s = snapshot(client)["schedule"]
    assert all(
        max(days.values()) <= cfg["people"][who] for who, days in s["booked"].items()
    )
    assert sum(s["loads"].values()) == sum(x["hours"] for x in s["plans"].values())
    assert (
        next(x for x in s["plans"][b]["tasks"] if x["step"] == "build")["start"]
        > s["plans"][a]["eta"]
    )
    advance(client, b, "copy")
    approve(client, b, "copy")
    assert load(client, b)["nodes"]["creative"]["state"] == "approved"
    post(client, b, "run", 409)


def test_commercial_close_and_qa_gate(client, monkeypatch):
    pid = create(client)
    b = load(client, pid)["budget"]
    b.update(
        fee=5000,
        extras=100,
        baseline_cost=3400,
        baseline={k: 10 for k in b["rates"]},
        reference="Completed job #13",
    )
    post(client, pid, "budget", **b)
    result = load(client, pid)["commercial"]
    assert result["forecast"]["cost"] == 100 + sum(b["estimates"].values()) * 60
    assert (
        result["forecast"]["labour_reduction"]
        == (50 - sum(b["estimates"].values())) * 60
    )
    assert result["actual"] is None
    post(client, pid, "hours", department="Design", hours=3.5, evidence="Time sheet")
    post(client, pid, "budget", 409, **{**b, "reference": "restatement"})
    close = {
        "revenue": 5000,
        "extras": 150,
        "evidence": "Reconciled timesheets and invoices",
    }
    post(client, pid, "close", 409, "approver", **close)
    advance(client, pid, "build")
    approve(client, pid, "build")

    async def fail(p):
        return {"checks": [], "failures": ["Contrast"]}

    async def ok(p):
        return {"checks": ["Pass"], "failures": []}

    monkeypatch.setattr(team_agents, "qa", fail)
    post(client, pid, "run")
    approve(client, pid, "qa", status=409)
    post(client, pid, "edit", 409, step="qa", text="override")
    monkeypatch.setattr(team_agents, "qa", ok)
    post(client, pid, "run", retry="qa")
    advance(client, pid, "launch")
    approve(client, pid, "launch", status=422)
    approve(client, pid, "launch", checks=["client", "rights", "technical"])
    post(client, pid, "close", role="approver", **close)
    result = load(client, pid)["commercial"]
    assert result["actual"] == {
        "cost": 360,
        "profit": 4640,
        "margin": 92.8,
        "labour_reduction": 2790,
        "delivery_reduction": 3040,
    }
    assert result["waits"] and result["waits"][0]["hours"] >= 0
    assert (
        next(r for r in result["rows"] if r["department"] == "Design")["actual_saved"]
        == 6.5
    )
    post(client, pid, "hours", 409, department="Design", hours=1, evidence="Late entry")


@pytest.mark.skipif(
    not shutil.which("node") or not shutil.which("chromium"),
    reason="requires Node and Chromium",
)
def test_real_website_qa(client):
    pid = create(client, "A <script>unsafe()</script>")
    p = advance(client, pid, "qa")
    assert p["nodes"]["qa"]["versions"][0]["qa"]["pages"] == 2
    response = client.get(
        ROOT + f"/projects/{pid}/site?revision={p['revision']}", headers=ADMIN
    )
    site = zipfile.ZipFile(io.BytesIO(response.content))
    assert len(site.namelist()) == 2 and b"<script>" not in site.read("index.html")
    path = ROOT + f"/projects/{pid}/site?preview=true&revision="
    preview = client.get(path + str(p["revision"]), headers=as_role("viewer"))
    assert preview.headers["cache-control"] == "no-store"
    proof = preview.json()
    assert proof["sha256"] == p["nodes"]["build"]["versions"][-1]["sha256"]
    assert {k: v.encode() for k, v in proof["documents"].items()} == {
        k: site.read(k) for k in site.namelist()
    }
    assert client.get(path + "0", headers=ADMIN).status_code == 409
    other = {"Authorization": "Bearer unit-other-admin"}
    assert client.get(path + str(p["revision"]), headers=other).status_code == 404
    assert (
        client.get(ROOT + "/demo/site?style=Modern", headers=ADMIN).status_code == 403
    )


@pytest.mark.parametrize("service", ["gmail", "drive", "asana"])
def test_encrypted_oauth_sync_and_once_only_delivery(client, monkeypatch, service):
    monkeypatch.setenv("MONOLITH_CONNECTOR_KEY", Fernet.generate_key().decode())
    monkeypatch.setenv("MONOLITH_OAUTH_ORIGIN", "https://testserver")
    monkeypatch.setenv("MONOLITH_" + service.upper() + "_CLIENT_ID", "client")
    monkeypatch.setenv("MONOLITH_" + service.upper() + "_CLIENT_SECRET", "hidden")
    sent, reads, grants = [], [], []

    def response(data, status=200):
        return httpx.Response(
            status, json=data, request=httpx.Request("GET", "https://example.invalid")
        )

    def write(url, **kwargs):
        if "token" in url:
            grants.append(kwargs["data"]["grant_type"])
            return response(
                {
                    "access_token": "access-test",
                    "refresh_token": "refresh-test",
                    "expires_in": 1 if len(grants) == 1 else 3600,
                }
            )
        sent.append((url, kwargs))
        return response({"data": {"gid": "123"}, "id": "456"})

    def read(url, **kwargs):
        reads.append(url)
        if len(reads) == 1:
            return response({}, 503)
        return response(
            {
                "data": [{"gid": "123", "name": "work"}],
                "files": [{"id": "f", "name": "file"}],
                "messages": [{"id": "m", "threadId": "8"}],
            }
        )

    monkeypatch.setattr(httpx, "post", write)
    monkeypatch.setattr(httpx, "get", read)
    base = ROOT + "/connections/" + service
    assert client.post(base + "/start", headers=as_role("viewer")).status_code == 403
    r = client.post("https://testserver" + base + "/start", headers=ADMIN)
    state = parse_qs(urlsplit(r.json()["url"]).query)["state"][0]
    params = {"state": state, "code": "code"}
    assert client.get(connectors.CALLBACK, params=params).status_code == 403
    callback = "https://testserver" + connectors.CALLBACK
    client.get(callback, params=params).raise_for_status()
    assert client.get(callback, params=params).status_code >= 400
    client.post(base + "/sync", headers=ADMIN).raise_for_status()
    assert grants == ["authorization_code", "refresh_token"]
    assert len(reads) >= 2
    with store.engine.connect() as c:
        data = str(list(c.scalars(select(store.records.c.payload))))
        assert "refresh-test" not in data and "access-test" not in data
    assert "refresh-test" not in client.get(ROOT + "/connections", headers=ADMIN).text
    pid = create(client)

    async def ok(p):
        return {"checks": ["Pass"], "failures": []}

    monkeypatch.setattr(team_agents, "qa", ok)
    advance(client, pid, "review")
    approve(client, pid, "review")
    post(
        client,
        pid,
        "proposals",
        service=service,
        step="review",
        target="qa@example.invalid" if service == "gmail" else "123",
        title="Review",
    )
    key = next(iter(load(client, pid)["proposals"]))
    assert not sent
    path = "proposals/" + key
    post(client, pid, path, 403, approve=True)
    post(client, pid, path, role="approver", approve=True)
    post(client, pid, path, 409, "approver", approve=True)
    assert len(sent) == 1 and load(client, pid)["proposals"][key]["state"] == "sent"
    client.post(base + "/disconnect", headers=ADMIN).raise_for_status()
    assert not client.get(ROOT + "/connections", headers=ADMIN).json()[service][
        "connected"
    ]


def test_intake_document_formats_and_limits():
    from monolith.team_intake import extract
    from reportlab.pdfgen import canvas

    pdf = io.BytesIO()
    doc = canvas.Canvas(pdf)
    doc.drawString(10, 700, "Scope evidence")
    doc.save()
    assert extract("notes.pdf", pdf.getvalue()) == "Scope evidence"
    word = io.BytesIO()
    with zipfile.ZipFile(word, "w") as archive:
        archive.writestr(
            "word/document.xml",
            '<w:document xmlns:w="urn:word"><w:t>Client interview</w:t></w:document>',
        )
    assert extract("brief.docx", word.getvalue()) == "Client interview"
    for filename, content, status in [
        ("bad.pdf", b"bad", 422),
        ("bad.exe", b"no", 422),
        ("large.md", b"x" * 4194305, 413),
    ]:
        with pytest.raises(connectors.HTTPException) as error:
            extract(filename, content)
        assert error.value.status_code == status


def test_inflight_source_change_and_expired_claim(client, monkeypatch):
    from monolith.team_api import invalidate
    from monolith.team_store import project, record

    pid = create(client)
    original = team_agents.generate

    async def concurrent(p, k, provider):
        if k == "scope":
            with store.locked("northstar") as c:
                latest = project(c, "northstar", pid)
                invalidate(latest, "scope")
                record(c, "northstar", latest, "External revision")
        return await original(p, k, provider)

    monkeypatch.setattr(team_agents, "generate", concurrent)
    post(client, pid, "run")
    p = load(client, pid)
    assert p["nodes"]["scope"]["state"] == "pending"
    assert p["nodes"]["brand"]["state"] == "review"
    with store.locked("northstar") as c:
        p = project(c, "northstar", pid)
        p["nodes"]["scope"].update(state="running", claim="interrupted", lease=0)
        connectors.put(c, "northstar", "project", pid, p)
    monkeypatch.setattr(team_agents, "generate", original)
    post(client, pid, "run", retry="scope")
    assert load(client, pid)["nodes"]["scope"]["state"] == "review"


def test_provider_boundary_and_pending_finances(client, monkeypatch):
    pid = create(client)
    seen = []

    async def model(self, step, inputs):
        seen.append((step, inputs))
        return "Editable " + step

    monkeypatch.setattr(team_agents, "model_available", lambda: True)
    monkeypatch.setattr(team_agents.AgentProvider, "draft", model)
    post(client, pid, "run", role="admin", provider="agent")
    assert {k for k, _ in seen} == {"scope", "brand"}
    assert next(i for k, i in seen if k == "brand")["evidence"] == {}
    p = load(client, pid)
    assert p["nodes"]["brand"]["versions"][0]["provider"] == "agent"
    assert p["commercial"]["forecast"]["profit"] is None
    assert p["commercial"]["actual"] is None
    assert all(r["actual_saved"] is None for r in p["commercial"]["rows"])


def test_work_assignment_and_targeted_drafting(client):
    pid = create(client)
    assert snapshot(client)["writers"] == ["qa-admin", "qa-analyst"]
    rev = load(client, pid)["revision"]
    post(client, pid, "assign", 403, "viewer", step="brand", assignee="qa-analyst")
    post(client, pid, "assign", 422, "admin", step="brand", assignee="qa-viewer")
    post(client, pid, "assign", 403, step="brand", assignee="qa-admin")
    post(client, pid, "assign", step="brand", assignee="qa-analyst")
    post(client, pid, "assign", 409, "admin", revision=rev, step="brand", assignee="")
    post(client, pid, "assign", role="admin", step="brand", assignee="qa-admin")
    post(client, pid, "assign", 403, step="brand", assignee="qa-analyst")
    post(client, pid, "run", 409, step="position")
    post(client, pid, "run", 422, step="scope", retry="scope")
    post(client, pid, "run", step="brand")
    p = load(client, pid)
    assert p["nodes"]["brand"]["assignee"] == "qa-admin"
    assert p["nodes"]["brand"]["state"] == "review"
    assert p["nodes"]["scope"]["state"] == "pending"
    assert any(h["event"] == "Assignment" for h in p["history"])
    approve(client, pid, "brand")
    post(client, pid, "assign", 409, "admin", step="brand", assignee="")


def test_capacity_wait_excludes_review(client):
    pid = create(client)
    r = client.post(ROOT + "/capacity", headers=ADMIN, json={
        "people": {"qa-analyst": 2, "Pool": 8}, "review_days": 3, "revision": 0
    })
    r.raise_for_status()
    for step in ("scope", "brand"):
        post(client, pid, "assign", step=step, assignee="qa-analyst")
    tasks = snapshot(client)["schedule"]["plans"][pid]["tasks"]
    assert tasks[0]["capacity_wait"] == 0
    assert tasks[1]["capacity_wait"] == 1
    assert tasks[1]["owner"] == "qa-analyst"


def test_review_trial_is_tenant_scoped_read_only_and_uses_scheduler(client):
    first = create(client)
    second = create(client, name="After Elm", after=first)
    before = snapshot(client)
    route = ROOT + "/scenario?review_days="
    trial = client.get(route + "0", headers=as_role("viewer")).json()
    assert set(trial["projects"]) == {first, second}
    assert trial["projects"][first]["eta"] < before["schedule"]["plans"][first]["eta"]
    assert client.get(route + "31", headers=ADMIN).status_code == 422
    assert client.get(route + "0").status_code == 401
    other = {"Authorization": "Bearer unit-other-admin"}
    assert client.get(route + "0", headers=other).json()["projects"] == {}
    assert snapshot(client) == before
    client.post(
        ROOT + "/capacity",
        json={**before["capacity"], "review_days": 0},
        headers=ADMIN,
    ).raise_for_status()
    plans = snapshot(client)["schedule"]["plans"]
    for pid in (first, second):
        assert plans[pid]["eta"] == trial["projects"][pid]["eta"]
        assert plans[pid]["late"] == trial["projects"][pid]["late"]
        assert plans[pid]["hours"] == before["schedule"]["plans"][pid]["hours"]


def test_capacity_trial_matches_saved_plan_without_writing_or_booking_reviews(client):
    pid = create(client)
    post(client, pid, "run", step="scope")
    create(client, name="Another", after=pid)
    before = snapshot(client)
    cap = before["capacity"]
    route = ROOT + "/scenario?review_days=2&member=0&hours=3"
    url = route + "&revision=" + str(cap["revision"])
    assert client.get(route).status_code == 401
    assert client.get(route, headers=ADMIN).status_code == 409
    assert client.get(route + "&revision=99", headers=ADMIN).status_code == 409
    trial = client.get(url, headers=as_role("viewer")).json()["schedule"]
    assert snapshot(client) == before
    owner = before["schedule"]["members"][0]
    people = {**cap["people"], owner: 3}
    booked = {}
    for key, plan in trial["plans"].items():
        assert plan["hours"] == before["schedule"]["plans"][key]["hours"]
        for task in plan["tasks"]:
            assert sum(h for _, h in task["slots"]) == task["hours"]
            for day, h in task["slots"]:
                slot = task["owner"], day
                booked[slot] = booked.get(slot, 0) + h
                assert booked[slot] <= people[task["owner"]]
    review = next(t for t in trial["plans"][pid]["tasks"] if t["step"] == "scope")
    assert review["hours"] == 0 and not review["slots"]
    other = {"Authorization": "Bearer unit-other-admin"}
    assert not client.get(route + "&revision=0", headers=other).json()["schedule"]["plans"]
    client.post(
        ROOT + "/capacity", headers=ADMIN,
        json={**cap, "review_days": 2, "people": people},
    ).raise_for_status()
    assert snapshot(client)["schedule"] == trial
    assert client.get(url, headers=ADMIN).status_code == 409


@pytest.mark.parametrize("args", ["member=0", "hours=2", "member=-1&hours=4",
                                  "member=2&hours=2", "member=0&hours=0", "member=0&hours=13"])
def test_capacity_trial_rejects_invalid_input(client, args):
    route = ROOT + "/scenario?review_days=1&revision=0&" + args
    assert client.get(route, headers=ADMIN).status_code == 422


def test_creative_brief_is_scoped_and_rechecked_before_approval(client, monkeypatch):
    pid = create(client)
    seen = []
    brief = dict(tone="Direct", latitude="Balanced", include="Calm advice",
                 exclude="guaranteed", max_words=12)

    async def complete(self, step, inputs, task):
        seen.append((step, inputs, task))
        return "A guaranteed result."

    monkeypatch.setattr(team_agents, "model_available", lambda: True)
    monkeypatch.setattr(team_agents.AgentProvider, "complete", complete)
    options = dict(provider="agent", creative_brief=brief)
    post(client, pid, "run", 422, "admin", **options)
    post(client, pid, "run", 422, "admin", step="scope", **options)
    post(client, pid, "run", 422, "admin", step="brand", creative_brief=brief)
    post(client, pid, "run", 403, "analyst", step="brand", **options)
    post(client, pid, "run", 422, "admin", step="brand", provider="agent",
         creative_brief={**brief, "exclude": "Calm"})
    assert not seen
    post(client, pid, "run", role="admin", step="brand", **options)
    assert len(seen) == 1 and seen[0][0] == "brand"
    assert seen[0][1]["creative_brief"] == brief
    assert "literal text" in seen[0][2]
    node = load(client, pid)["nodes"]["brand"]
    assert node["state"] == "review"
    assert node["versions"][0]["creative_brief"] == brief
    post(client, pid, "review", 409, "approver", step="brand", version=1, decision="approve")
    post(client, pid, "edit", step="brand", text="Calm advice " + "word " * 12)
    post(client, pid, "review", 409, "approver", step="brand", version=2, decision="approve")
    post(client, pid, "edit", step="brand", text="Calm advice for families.")
    approve(client, pid, "brand")
    post(client, pid, "run", step="scope")
    assert "creative_brief" not in load(client, pid)["nodes"]["scope"]["versions"][0]
    assert len(seen) == 1


def territory(style="Modern"):
    return dict(style=style, typography="Italic", photo="tide", ink="#162744",
                paper="#FFFFFF", accent="#B3D562", headline="Find your way",
                positioning="Help people navigate the market.", voice="Warm and simple")


def test_option_library_is_project_scoped_and_preserves_approval(client):
    pid = create(client)
    post(client, pid, "run")
    approve(client, pid, "brand")
    prior = load(client, pid)
    data = dict(step="brand", concept=territory())
    post(client, pid, "alternatives", 403, "viewer", **data)
    post(client, pid, "alternatives", 409, step="copy", concept=territory())
    post(client, pid, "alternatives", 422, step="brand", concept={**territory(), "ink":"url(x)"})
    post(client, pid, "alternatives", **data)
    post(client, pid, "alternatives", 409, revision=prior["revision"], **data)
    post(client, pid, "alternatives", **data)
    project = load(client, pid)
    brand = project["nodes"]["brand"]
    assert brand["versions"] == prior["nodes"]["brand"]["versions"]
    assert brand["state"] == "approved"
    assert [x["value"] for x in brand["alternatives"]] == [territory()]
    assert "alternatives" not in load(client, create(client,"Other"))["nodes"]["brand"]
    assert client.post(ROOT + "/projects/" + pid + "/alternatives",
        headers={"Authorization":"Bearer unit-other-admin"},
        json={**data,"revision":0}).status_code == 404


def test_model_options_and_targeted_refinement(client, monkeypatch):
    pid = create(client)
    post(client, pid, "run")
    calls = []

    async def complete(self, step, inputs, task):
        calls.append(inputs)
        if step == "brand":
            return json.dumps([territory(k) for k in ("Editorial","Modern","Organic")])
        return json.dumps(["Talk to us", "Book a call", "Ask our team"])

    monkeypatch.setattr(team_agents, "model_available", lambda: True)
    monkeypatch.setattr(team_agents.AgentProvider, "complete", complete)
    post(client, pid, "alternatives", 403, step="brand", explore="Distinctive")
    post(client, pid, "alternatives", role="admin", step="brand", explore="Distinctive")
    assert len(calls) == 1
    assert len(load(client,pid)["nodes"]["brand"]["alternatives"]) == 3
    advance(client, pid, "copy")
    post(client,pid,"edit",step="copy", text="Hello there. Call us today.\nVisit the studio.")
    settings = dict(step="copy",explore="More concise",role="admin")
    post(client,pid,"alternatives",422,selection="unrelated", **settings)
    post(client,pid,"alternatives",selection="Call us", **settings)
    assert len(calls) == 2 and "brand" in calls[-1]["approved"]
    node = load(client,pid)["nodes"]["copy"]
    assert node["alternatives"][0]["value"] == "Hello there. Talk to us today."
    assert node["versions"][-1]["text"].startswith("Hello there. Call us")
    post(client,pid,"alternatives",step="copy",page=1,wording="Other line")
    post(client,pid,"alternatives",422,step="copy",page=1,wording="Two\nlines")
    post(client,pid,"alternatives",422,step="seo",wording="No separator")


def test_options_reject_failed_and_stale_provider_results(client, monkeypatch):
    pid = create(client)
    post(client,pid,"run")
    async def complete(self, step, inputs, task):
        if inputs["focus"] == "Distinctive":
            import asyncio
            await asyncio.to_thread(post,client,pid,"alternatives",409,"admin",step="brand",explore="Closer to brief")
            await asyncio.to_thread(post,client,pid,"edit",step="brand",text="A new brand voice")
            return json.dumps([territory(k) for k in ("Editorial","Modern","Organic")])
        return '["malformed"]'
    monkeypatch.setattr(team_agents, "model_available", lambda: True)
    monkeypatch.setattr(team_agents.AgentProvider, "complete", complete)
    for focus in ("Closer to brief", "Distinctive"):
        post(client,pid,"alternatives",409,"admin",step="brand",explore=focus)
    p = load(client,pid)
    assert "alternatives" not in p["nodes"]["brand"]
    assert p["history"][-1]["event"] == "Exploration discarded"
