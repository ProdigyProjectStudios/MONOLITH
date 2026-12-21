"""Regression tests proving strict isolation between demo:showcase and private tenants."""

import json
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine

from monolith import access, main, settings, store


def _private_identities():
    return json.dumps(
        {
            "acme-private": {
                "owner": {"role": "admin", "token": "a" * 40},
                "auditor": {"role": "viewer", "token": "b" * 40},
            }
        }
    )


def _setup_env(monkeypatch, tmp_path):
    db = tmp_path / "isolation.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db}")
    monkeypatch.setenv("MONOLITH_ENV", "development")
    monkeypatch.setenv("MONOLITH_SEED_DEMO", "0")
    monkeypatch.setenv("MONOLITH_TEAM_DEMO", "0")
    monkeypatch.setenv("MONOLITH_LOAD_DEFAULT_SOURCE", "1")
    monkeypatch.setenv("TENANT_IDENTITIES", _private_identities())
    monkeypatch.setenv("SESSION_SECRET", "s" * 48)
    monkeypatch.setenv("AUTH_USERNAME", "admin")
    monkeypatch.setenv("AUTH_PASSWORD", "super-secret-pass-99")
    monkeypatch.setenv("MONOLITH_MODEL_CALLS_ENABLED", "0")
    settings._registry.cache_clear()
    main._LOGIN_FAILURES.clear()
    main._REPORT_CACHE.clear()
    monkeypatch.setattr(store, "engine", create_engine(f"sqlite:///{db}"))


def test_reserved_demo_namespace_and_actor_rejected(monkeypatch):
    settings._registry.cache_clear()
    monkeypatch.setenv(
        "TENANT_IDENTITIES",
        json.dumps({"demo:private": {"owner": {"role": "admin", "token": "c" * 40}}}),
    )
    with pytest.raises(RuntimeError, match="reserved"):
        settings.identity_registry()

    settings._registry.cache_clear()
    monkeypatch.setenv(
        "TENANT_IDENTITIES",
        json.dumps({"acme": {"demo-visitor": {"role": "admin", "token": "d" * 40}}}),
    )
    with pytest.raises(RuntimeError, match="distinct named actor"):
        settings.identity_registry()
    settings._registry.cache_clear()


def test_showcase_demo_completely_isolated_from_private_tenant(monkeypatch, tmp_path):
    _setup_env(monkeypatch, tmp_path)

    with TestClient(main.app) as admin_client, TestClient(main.app) as demo_client:
        # 1. Admin signs in to private tenant acme-private
        login = admin_client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "super-secret-pass-99"},
        )
        assert login.status_code == 200, login.text
        assert login.json()["identity"]["role"] == "admin"

        ws_priv = admin_client.get("/api/workspace?include_data=true").json()
        assert ws_priv["tenant"] == "acme-private"
        # Private tenant must NOT be polluted with fictional Northstar sources or showcase projects
        assert ws_priv["data"]["sources"] == []
        assert admin_client.get("/api/team").json()["projects"] == []

        # Create a confidential project in acme-private
        created = admin_client.post(
            "/api/team/projects",
            data={
                "name": "Confidential M&A Launch",
                "owner": "Private Partner",
                "deadline": "2027-03-01",
                "pages": "Home,Deal Room",
            },
            files={"files": ("secret-brief.txt", b"Strictly confidential client brief.")},
        )
        assert created.status_code == 200, created.text
        private_pid = created.json()["id"]

        # 2. Demo visitor uses One-click Demo Login -> full admin role strictly inside demo:showcase
        demo = demo_client.post("/api/auth/demo")
        assert demo.status_code == 200, demo.text
        ident = demo.json()["identity"]
        assert ident["actor"] == access.SHOWCASE_ACTOR
        assert ident["role"] == "admin"
        assert "decisions:approve" in ident["permissions"]
        assert "sources:write" in ident["permissions"]
        assert "operations:manage" in ident["permissions"]

        ws_demo = demo_client.get("/api/workspace?include_data=true").json()
        assert ws_demo["tenant"] == access.SHOWCASE_TENANT
        assert len(ws_demo["data"]["sources"]) == 5

        demo_projects = demo_client.get("/api/team").json()["projects"]
        demo_names = {p["name"] for p in demo_projects}
        assert "Alder & Cove Architecture" in demo_names
        assert "Confidential M&A Launch" not in demo_names

        # Alder & Cove Architecture is seeded end-to-end with approved inputs, studios, website build, QA, and launch ready for review
        alder = next(p for p in demo_projects if p["name"] == "Alder & Cove Architecture")
        for step in ("scope", "brand", "cost", "position", "map", "creative", "seo", "copy", "build", "qa", "review"):
            assert alder["nodes"][step]["state"] == "approved", f"{step} not approved"
        assert alder["nodes"]["launch"]["state"] == "review"
        assert len(alder["nodes"]["brand"].get("alternatives", [])) >= 3
        assert len(alder["nodes"]["copy"].get("alternatives", [])) >= 3
        site_res = demo_client.get(
            f"/api/team/projects/{alder['id']}/site?revision={alder['revision']}"
        )
        assert site_res.status_code == 200
        assert site_res.content[:2] == b"PK"
        assert b"index.html" in site_res.content

        # 3. Demo visitor cannot access private project by ID (run, review, expert, site)
        assert demo_client.post(
            f"/api/team/projects/{private_pid}/run", json={"revision": 1}
        ).status_code == 404
        assert demo_client.post(
            f"/api/team/projects/{private_pid}/review",
            json={
                "revision": 1,
                "step": "scope",
                "version": 1,
                "decision": "approve",
                "checks": [],
            },
        ).status_code == 404
        assert demo_client.get(
            f"/api/team/projects/{private_pid}/expert/copy?revision=1"
        ).status_code == 404
        # Administrative settings, real integrations, and paid models remain protected (403)
        assert demo_client.get("/api/operations").status_code == 403

        # 4. Forged demo-visitor cookie targeting private tenant is rejected
        forged = access.sign_session(
            access.Principal("acme-private", access.SHOWCASE_ACTOR, "admin")
        )
        assert access.verify_session(forged) is None

        # 5. Resetting demo:showcase restores fictional showcase projects without touching acme-private
        demo_create = demo_client.post(
            "/api/team/projects",
            data={
                "name": "Temporary Demo Scratchpad",
                "owner": "Visitor",
                "deadline": "2027-02-01",
                "pages": "Home",
            },
            files={"files": ("note.txt", b"Temporary test.")},
        )
        assert demo_create.status_code == 200
        reset = demo_client.post("/api/auth/demo/reset")
        assert reset.status_code == 200, reset.text

        after_demo = {p["name"] for p in demo_client.get("/api/team").json()["projects"]}
        assert "Temporary Demo Scratchpad" not in after_demo
        assert "Alder & Cove Architecture" in after_demo

        # Private tenant data is 100% intact
        after_priv = [p["name"] for p in admin_client.get("/api/team").json()["projects"]]
        assert after_priv == ["Confidential M&A Launch"]


def test_login_rate_limiting(monkeypatch, tmp_path):
    _setup_env(monkeypatch, tmp_path)
    with TestClient(main.app) as client:
        for _ in range(main._LOGIN_MAX_FAILURES):
            r = client.post(
                "/api/auth/login",
                json={"username": "admin", "password": "wrong-password"},
            )
            assert r.status_code == 401
        blocked = client.post(
            "/api/auth/login",
            json={"username": "admin", "password": "super-secret-pass-99"},
        )
        assert blocked.status_code == 429
        assert "Retry-After" in blocked.headers
