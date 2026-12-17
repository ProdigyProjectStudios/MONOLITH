"""Provider-off packaging checks, with no external services."""

import json
import os
import sys

import pytest
from fastapi.testclient import TestClient

from monolith import launch


@pytest.fixture
def env(monkeypatch, tmp_path):
    for name in list(os.environ):
        if name.startswith(
            (
                "MONOLITH_",
                "HUBSPOT_",
                "OPENAI_",
                "AI_INTEGRATIONS_",
                "TENANT_",
                "REDIS_",
                "OTEL_",
            )
        ):
            monkeypatch.delenv(name)
    for k, v in dict(
        MONOLITH_ENV="production",
        MONOLITH_RUNTIME_PROFILE="pilot",
        MONOLITH_SEED_DEMO="0",
        DATABASE_URL="postgresql+psycopg://user:DO-NOT-LOG@db.example/app?sslmode=verify-full",
        WEB_ORIGINS="https://app.example",
        PORT="8174",
        TENANT_IDENTITIES=json.dumps(
            {
                "sample": {
                    "review": {"role": "viewer", "token": "v" * 40},
                    "owner": {"role": "admin", "token": "a" * 40},
                }
            }
        ),
    ).items():
        monkeypatch.setenv(k, v)
    for name in ("playwright-core", "axe-core"):
        pkg = tmp_path / "node_modules" / name
        pkg.mkdir(parents=True)
        (pkg / "package.json").write_text("{}")
    (tmp_path / "index.html").write_text('<html data-runtime="production"></html>')
    monkeypatch.setattr(launch, "ROOT", tmp_path)
    monkeypatch.setattr(launch, "DIST", tmp_path)
    monkeypatch.setattr(launch.shutil, "which", lambda _: "present")
    return tmp_path


@pytest.mark.parametrize(
    "name,value",
    [
        ("MONOLITH_MODEL_CALLS_ENABLED", "1"),
        ("MONOLITH_TEAM_AI", "1"),
        ("MONOLITH_TEAM_DEMO", "1"),
        ("MONOLITH_SEED_DEMO", "1"),
        ("MONOLITH_AGENCY_LOCAL_MODEL", "1"),
        ("MONOLITH_CONNECTOR_KEY", "test"),
        ("MONOLITH_RUNTIME_PROFILE", "full"),
        ("REDIS_URL", "redis://cache"),
        ("WEB_ORIGINS", "https://a.com,https://b.com"),
        ("WEB_ORIGINS", "https://*.example"),
        ("WEB_ORIGINS", "http://example.org"),
        ("TENANT_TOKENS", '{"other":"test"}'),
        ("DATABASE_URL", "sqlite:///dev.db"),
        ("DATABASE_URL", "postgresql+psycopg://user@db.example/app"),
        ("PORT", "0"),
        ("AI_INTEGRATIONS_OPENAI_API_KEY", "incomplete"),
    ],
)
def test_preflight_refuses_unsafe_profile(env, monkeypatch, name, value):
    monkeypatch.setenv(name, value)
    with pytest.raises(launch.Blocked):
        launch.configuration()


def test_offline_preflight_has_no_io_to_services_or_secrets(env, monkeypatch, capsys):
    monkeypatch.setattr(
        launch, "services", lambda *a, **kw: pytest.fail("contacted services")
    )
    monkeypatch.setattr(sys, "argv", ["launch", "preflight"])
    launch.run()
    out = capsys.readouterr().out
    assert "DO-NOT-LOG" not in out and "v" * 40 not in out
    assert json.loads(out)["services"] == "unchecked"
    monkeypatch.setenv("MONOLITH_RUNTIME_PROFILE", "full")
    monkeypatch.setenv("REDIS_URL", "rediss://:synthetic@cache.example/0")
    assert launch.configuration() == ("full", 8174, "https://app.example")
    (env / "index.html").write_text('<html data-runtime="showcase"></html>')
    with pytest.raises(launch.Blocked):
        launch.configuration()


def test_gateway_never_serves_export_for_api(env):
    # No lifespan here. This checks middleware and routing without a DB.
    client = TestClient(launch.gateway("https://app.example"))
    assert 'data-runtime="production"' in client.get("/").text
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/api/workspace").status_code == 401
    assert (
        client.get(
            "/api/workspace", headers={"Origin": "https://other.example"}
        ).status_code
        == 403
    )
    response = client.get(
        "/api/unknown", headers={"Authorization": "Bearer " + "v" * 40}
    )
    assert response.status_code == 404 and "html" not in response.text
