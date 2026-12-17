"""Loopback only. Creates one deterministic investigation on a synthetic test database."""

import json
import os
import ssl
from pathlib import Path
from urllib.parse import urlsplit

import httpx

origin = os.environ["MONOLITH_STAGING_URL"]
if urlsplit(origin).hostname != "127.0.0.1" or not origin.startswith(
    "https://127.0.0.1:"
):
    raise SystemExit("Use the disposable loopback TLS gateway.")
if os.getenv("MONOLITH_STAGING_SYNTHETIC") != "1":
    raise SystemExit("Requires a disposable synthetic Northstar database.")
context = ssl.create_default_context(cafile=os.environ["MONOLITH_STAGING_CA"])
token = Path(os.environ["MONOLITH_ADMIN_TOKEN_FILE"]).read_text().strip()
with httpx.Client(
    base_url=origin + "/api/", verify=context, trust_env=False, timeout=90
) as client:
    assert client.get("workspace").status_code == 401
    assert (
        client.get(
            "workspace", headers={"Origin": "https://unrelated.invalid"}
        ).status_code
        == 403
    )
    client.headers.update({"Authorization": "Bearer " + token, "Origin": origin})
    assert client.get("health/ready").json()["status"] == "ready"
    state = client.get("runtime/readiness").json()
    assert state["provider"]["calls_enabled"] is False
    result = client.post("investigations", json={"days": 30, "mode": "deterministic"})
    result.raise_for_status()
    path = "investigations/" + result.json()["id"]
    with client.stream("GET", path + "/events") as stream:
        assert stream.headers["content-type"].startswith("text/event-stream")
        assert stream.headers["X-Accel-Buffering"] == "no"
        events = [
            json.loads(line[6:])
            for line in stream.iter_lines()
            if line.startswith("data: ")
        ]
    assert len(events) > 1
    assert all(event["kind"] != "model_call" for event in events)
    resumed = client.get(
        path + "/events", headers={"Last-Event-ID": str(events[-2]["seq"])}
    )
    assert [
        json.loads(row[6:])
        for row in resumed.text.splitlines()
        if row.startswith("data: ")
    ] == events[-1:]
    run = client.get(path).json()
    assert run["status"] == "completed" and not run.get("approval")
    print(
        state["queue"]["mode"],
        len(events),
        "events, TLS, identity, origin, SSE resume and completion passed",
    )
