import json
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from monolith import store
from monolith.main import app
from monolith.discovery import discover, EXAMPLES
from monolith.solutions import Inputs, forecast

inputs = dict(
    volume=1200,
    minutes=10,
    rate=60,
    coverage=80,
    adoption=50,
    cash=25,
    errors=5,
    loss=20,
    build=870,
    operations=300,
    maintenance=60,
    model=30,
)


def test_financial():
    r = forecast(Inputs(**inputs))
    assert r == dict(
        hours=80,
        capacity=4800,
        avoided=480,
        cash=1680,
        annual=390,
        net=1290,
        payback=870 / 1290 * 12,
        years=[1290 * i - 870 for i in range(6)],
    )
    assert forecast(Inputs(**{**inputs, "adoption": 0}))["payback"] is None


def test_discovery():
    assert not discover(dict(events=[], sources=[]), 30)["signals"]
    for name in EXAMPLES:
        r = discover({}, 30, name)
        assert r["cases"] == 72 and r["variants"] >= 3 and r["synthetic"]
        assert any(s["repeats"] for s in r["signals"])
        assert sum(s["count"] for s in r["signals"]) == r["events"] - r["cases"]
        for s in r["signals"]:
            for pair in s["proof"]:
                assert pair["start"]["case"] == pair["end"]["case"]
                assert pair["end"]["activity"] == s["end"]


@pytest.fixture
def service(tmp_path, monkeypatch):
    engine = create_engine(f"sqlite:///{tmp_path}/cases.db")
    monkeypatch.setattr(store, "engine", engine)
    monkeypatch.setenv(
        "TENANT_IDENTITIES",
        json.dumps(
            {
                t: {
                    r: {"role": r, "token": f"test-{t}-{r}"}
                    for r in ["analyst", "approver", "viewer"]
                }
                for t in ["northstar", "separate"]
            }
        ),
    )
    monkeypatch.setenv("MONOLITH_ENV", "production")
    monkeypatch.setenv("MONOLITH_RATE_LIMIT_PER_MINUTE", "0")
    with TestClient(app) as client:

        def call(route="", body=None, role="analyst", tenant="northstar"):
            return client.request(
                "GET" if body is None else "POST",
                "/api/solutions" + route,
                json=body,
                headers={"Authorization": f"Bearer test-{tenant}-{role}"},
            )

        result = call().json()
        yield (
            client,
            call,
            dict(
                signal=result["signals"][0]["id"],
                fingerprint=result["fingerprint"],
                days=30,
                revision=0,
                inputs=inputs,
                option=2,
                owner="Ops team",
                note="Use matched cases",
            ),
        )
    engine.dispose()


def test_lifecycle(service):
    _, call, proposal = service
    key = proposal["signal"]
    path = "/" + key
    export = path + "/blueprint?revision="
    assert call("/propose", proposal, "viewer").status_code == 403
    assert call("/propose", {**proposal, "forecast": {}}).status_code == 422
    assert call("/propose", {**proposal, "fingerprint": "0" * 16}).status_code == 409
    assert call("/propose", proposal).json()[0]["forecast"]["net"] == 1290
    assert call(path, tenant="separate").json() == []
    assert call("/register", tenant="separate").json() == []
    assert call("/register", role="approver").json()[0]["kind"] == "proposed"
    assert "inputs" not in call("/register").json()[0]
    assert call(export + "1").status_code == 409
    base = dict(signal=key, revision=1, note="Checked against queue")
    review = {**base, "decision": "approved"}
    assert call("/review", review).status_code == 403
    assert call("/progress", {**base, "stage": "pilot"}).status_code == 409
    with ThreadPoolExecutor(2) as pool:
        assert sorted(
            pool.map(
                lambda _: call("/review", review, "approver").status_code, range(2)
            )
        ) == [200, 409]
    assert call(export + "2").json()["proposal"]["synthetic"]
    p = call(export + "2").json()["proposal"]
    assert len(p["alternatives"]) == 4 and len(p["architecture"]) == 4
    assert p["architecture"][0]["event"] == p["signal"]["start"]
    assert (
        call("/progress", {**base, "stage": "pilot", "revision": 2}).status_code == 200
    )
    measured = {
        **base,
        "stage": "measured",
        "revision": 3,
        "volume": 120,
        "before": 5,
        "after": 7,
        "start": "2025-01-01",
        "end": "2025-02-01",
    }
    assert call("/progress", measured).json()[-1]["hours"] == -4
    assert call("/propose", {**proposal, "revision": 4}).json()[-1]["version"] == 2
    assert call(export + "4").status_code == 409
    assert call(export + "5").status_code == 409


def test_changed_evidence(service):
    _, call, p = service
    assert call("/propose", p).status_code == 200
    with store.locked("northstar") as c:
        row = store.dataset("northstar", c)["events"][0]
        store.put(c, "northstar", "events", row["id"], {**row, "activity": "Changed"})
    assert (
        call(
            "/review",
            dict(
                signal=p["signal"], revision=1, note="human review", decision="approved"
            ),
            "approver",
        ).status_code
        == 409
    )


def test_unseen_workflow_import_and_review(service):
    """A synthetic conservation log exercises the normal user-upload path."""
    client, call, template = service
    csv = b"""case_id,activity,timestamp,system,department
G-1,Print catalogued,2026-03-01T10:00:00Z,Collection,Curators
G-1,Frame specified,2026-03-01T11:00:00Z,Workbench,Conservation
G-1,Print catalogued,2026-03-01T12:00:00Z,Collection,Curators
G-1,Frame specified,2026-03-01T15:00:00Z,Workbench,Conservation
G-2,Print catalogued,2026-03-02T10:00:00Z,Collection,Curators
G-2,Frame specified,2026-03-02T12:00:00Z,Workbench,Conservation
"""
    response = client.post(
        "/api/upload",
        files={"file": ("conservation.csv", csv, "text/csv")},
        headers={"Authorization": "Bearer test-separate-analyst"},
    )
    assert response.status_code == 200
    report = call(tenant="separate").json()
    assert report["cases"] == 2 and report["variants"] == 2
    s = report["signals"][0]
    assert (s["start"], s["end"]) == ("Print catalogued", "Frame specified")
    assert s["count"] == 3 and s["cases"] == 2 and s["repeats"] == 1
    assert (s["elapsed"], s["median"], s["p90"]) == (6, 2, 3)
    assert s["departments"] == ["Curators", "Conservation"]
    assert s["proof"][0]["end"]["file"] == "conservation.csv"
    assert s["support"] == "Limited"
    req = {**template, "signal": s["id"], "fingerprint": report["fingerprint"]}
    assert call("/propose", req, tenant="separate").status_code == 200
    assert call("/register").json() == []
    assert (
        call(
            "/review",
            dict(
                signal=s["id"],
                revision=1,
                note="Need a larger sample",
                decision="rejected",
            ),
            "approver",
            "separate",
        ).status_code
        == 200
    )
    assert (
        call("/" + s["id"] + "/blueprint?revision=2", tenant="separate").status_code
        == 409
    )


def test_trace_search_overlap_and_long_register():
    from monolith.discovery import trace, example

    report = discover({}, 30, "logistics")
    a, b = report["signals"][:2]
    query = dict(data={}, days=30, sample="logistics", signal=a["id"], compare=b["id"])
    page = trace(**query)
    assert page["matches"] == sum(page["buckets"]) == a["count"]
    assert page["shared"] + page["unique"] == a["cases"] + b["cases"]
    assert page["shared"] > 0
    assert len(page["rows"]) == 12 and trace(**query, offset=12)["rows"] != page["rows"]
    row = page["rows"][0]
    assert row["events"][row["index"]]["activity"] == a["end"]
    assert {x["case"] for x in trace(**query, search=row["case"].lower())["rows"]} == {
        row["case"]
    }
    rows = example("logistics")
    for x in rows:
        x["activity"] = x["id"]
    data = dict(events=rows, sources=[])
    big = discover(data, 30)
    assert big["total"] > 100 and len(big["signals"]) == 100
    selected = big["catalog"][-1]
    assert (
        discover(data, 30, selected=selected["id"])["signals"][-1]["end"]
        == selected["end"]
    )
    assert not trace(data, 30, "workspace", "0" * 16)["rows"]


def test_prior_window_boundary():
    from monolith.core import parse_csv

    src, rows = parse_csv(
        """case_id,activity,timestamp,system
a,Open,2026-03-01T10:00:00Z,Desk
a,Close,2026-03-01T12:00:00Z,Desk
b,Open,2026-03-08T12:00:00Z,Desk
b,Close,2026-03-08T12:00:00Z,Desk
""",
        "desk.csv",
        True,
    )
    result = discover(dict(events=rows, sources=[src]), 7)
    s = result["signals"][0]
    assert s["priorCount"] == 1 and s["priorMedian"] == 2
    assert s["ties"] == 1 and s["median"] == 0 and result["cases"] == 1


def test_compared_costs_and_independent_pilot_review(service):
    _, call, p = service
    comparison = {"option": 1, "inputs": dict(inputs, build=1200, model=0)}
    assert (
        call("/propose", dict(p, comparisons=[comparison, comparison])).status_code
        == 422
    )
    proposal = call("/propose", dict(p, comparisons=[comparison])).json()[0]
    basis = proposal["basis"]
    assert basis["version"] == 1
    assert basis["counterexample"]["hours"] == min(pair["hours"] for pair in proposal["signal"]["proof"])
    assert len(basis["tests"]) == 5
    assert proposal["downside"]["cash"] == proposal["forecast"]["avoided"] / 2
    assert proposal["downside"]["hours"] == proposal["forecast"]["hours"] / 2
    assert proposal["comparisons"][0]["forecast"]["years"][0] == -1200
    base = dict(signal=p["signal"], note="Human review of sample")
    assert (
        call(
            "/review", dict(base, revision=1, decision="approved"), "approver"
        ).status_code
        == 200
    )
    assert call("/progress", dict(base, stage="pilot", revision=2)).status_code == 200
    assert (
        call(
            "/progress",
            dict(
                base,
                stage="measured",
                revision=3,
                before=15,
                after=5,
                volume=120,
                start="2025-01-01",
                end="2025-01-31",
            ),
        ).status_code
        == 200
    )
    evidence = dict(
        base,
        revision=4,
        reference="Synthetic ledger A",
        baseline=3600,
        actual=2900,
        implementation=800,
    )
    assert call("/reconcile", evidence).status_code == 403
    result = call("/reconcile", evidence, "approver").json()[-1]
    assert result["hours"] == 20 and result["net"] == -100 and result["synthetic"]
    assert call("/reconcile", evidence, "approver").status_code == 409
    assert (
        call("/" + p["signal"] + "/blueprint?revision=5").json()["history"][-1]
        == result
    )
