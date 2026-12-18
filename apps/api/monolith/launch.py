"""Small same-origin host for the existing MONOLITH export and FastAPI app."""

import argparse
import json
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

from .settings import identity_registry
from .runtime_config import credential_status, provider_warnings

ROOT = Path(__file__).resolve().parents[3]
DIST = ROOT / "dist"
LOCAL = {"localhost", "127.0.0.1", "::1"}


class Blocked(Exception):
    """Only operator-safe messages. Never interpolate a setting or exception."""


def require(condition, message):
    if not condition:
        raise Blocked(message)


def configuration(*, allow_inference=False):
    env = os.environ
    require(env.get("MONOLITH_ENV") == "production", "Set MONOLITH_ENV to production.")
    require(
        env.get("MONOLITH_SEED_DEMO") == "0"
        and env.get("MONOLITH_TEAM_DEMO", "0") == "0",
        "Disable both demo modes.",
    )
    profile = env.get("MONOLITH_RUNTIME_PROFILE")
    require(profile in ("pilot", "full"), "Choose pilot or full explicitly.")
    origin = env.get("WEB_ORIGINS", "")
    u = urlsplit(origin)
    require(
        u.scheme == "https"
        and u.hostname
        and origin == "https://" + u.netloc
        and re.fullmatch(r"[a-z0-9-]+(?:[.][a-z0-9-]+)*", u.hostname)
        and not u.username
        and not u.password
        and (u.port is None or u.port > 0),
        "Set one exact HTTPS WEB_ORIGINS without a trailing slash.",
    )
    port = int(env.get("PORT", "8080"))
    require(1 <= port <= 65535, "Invalid PORT.")
    require(
        not json.loads(env.get("TENANT_TOKENS") or "{}"), "Remove shared TENANT_TOKENS."
    )
    identity_registry()
    identities = json.loads(env["TENANT_IDENTITIES"])
    for actors in identities.values():
        roles = {a["role"] for a in actors.values()}
        require(
            "admin" in roles and len(roles) > 1,
            "Each workspace needs an admin and a non-admin.",
        )
        require(
            all(
                len(a["token"]) >= 32 and not any(c.isspace() for c in a["token"])
                for a in actors.values()
            ),
            "Use unique randomly generated bearer tokens of at least 32 characters.",
        )
    db = urlsplit(env.get("DATABASE_URL", ""))
    require(
        db.scheme == "postgresql+psycopg"
        and db.hostname
        and db.path.strip("/")
        and db.username,
        "Set a persistent postgresql+psycopg DATABASE_URL.",
    )
    options = parse_qs(db.query, keep_blank_values=True)
    require(
        not (set(options) & {"host", "hostaddr", "service"})
        and (
            db.hostname in LOCAL
            or options.get("sslmode") in (["verify-full"], ["require"])
        ),
        "Require PostgreSQL TLS with sslmode=verify-full or sslmode=require off loopback.",
    )
    redis = urlsplit(env.get("REDIS_URL", ""))
    if profile == "full":
        require(
            redis.hostname
            and (
                (redis.scheme == "rediss" and redis.password and not redis.query)
                or (redis.hostname in LOCAL and redis.scheme == "redis")
            ),
            "Full requires a private authenticated REDIS_URL using rediss off loopback.",
        )
    else:
        require(
            not env.get("REDIS_URL"),
            "Pilot runs inline. Remove REDIS_URL or choose full.",
        )
    require(
        not any(
            value
            for k, value in env.items()
            if k.startswith(
                (
                    "MONOLITH_GMAIL_",
                    "MONOLITH_DRIVE_",
                    "MONOLITH_ASANA_",
                    "HUBSPOT_ACCESS_",
                    "HUBSPOT_REFRESH_",
                    "HUBSPOT_CLIENT_",
                )
            )
            or k
            in (
                "MONOLITH_CONNECTOR_KEY",
                "MONOLITH_OAUTH_ORIGIN",
                "HUBSPOT_TOKEN_KEY",
                "OTEL_EXPORTER_OTLP_ENDPOINT",
            )
        ),
        "Remove external integration credentials and telemetry exports from this launch profile.",
    )
    require(
        env.get("MONOLITH_AGENCY_LOCAL_MODEL", "0") == "0",
        "Disable local rehearsal suggestions.",
    )
    require(
        not provider_warnings(), "Resolve conflicting or incomplete provider settings."
    )
    if allow_inference:
        from .inference import readiness
        from .runtime_config import openai_configured, openai_base_url

        require(
            openai_configured()
            and openai_base_url().startswith("https://")
            and readiness()["status"] == "configured",
            "Check approved inference settings, ledger and limits.",
        )
    else:
        require(
            all(
                env.get(k, "0") == "0"
                for k in ("MONOLITH_MODEL_CALLS_ENABLED", "MONOLITH_TEAM_AI")
            ),
            "Provider-off entry requires the model and team switches at zero.",
        )
    if env.get("MONOLITH_SKIP_QA_BROWSER_CHECK", "0") != "1":
        require(
            not env.get("MONOLITH_QA_RUNNER")
            and shutil.which("node")
            and shutil.which(env.get("CHROMIUM_PATH") or "/usr/bin/chromium")
            and all(
                (ROOT / "node_modules" / name / "package.json").is_file()
                for name in ("playwright-core", "axe-core")
            ),
            "Install Node, Chromium and locked website QA dependencies.",
        )
    require(
        (DIST / "index.html").is_file()
        and 'data-runtime="production"' in (DIST / "index.html").read_text(),
        "Missing production export. Run npm run replit -- build.",
    )
    return profile, port, origin


def services(profile, *, running=False):
    from . import store
    from sqlalchemy import text

    with store.engine.connect() as c:
        require(
            c.scalar(text("select 1 from pg_available_extensions where name='vector'"))
            == 1,
            "pgvector unavailable.",
        )
        if running:
            names = set(c.scalars(text("select name from schema_migrations")))
            require(
                all(
                    p.name in names
                    for p in (ROOT / "apps/api/migrations").glob("*.sql")
                )
                and c.scalar(text("select 1 from pg_extension where extname='vector'"))
                == 1,
                "Database migrations or pgvector missing.",
            )
    if profile == "full":
        from .runtime_readiness import execution_status

        queue, worker = execution_status()
        require(queue["status"] == "reachable", "Queue unavailable.")
        if running:
            require(
                worker["status"] == "online" and worker["reported"] == worker["active"],
                "Check MONOLITH worker heartbeats.",
            )


def gateway(origin):
    from .main import app
    from starlette.responses import Response
    from starlette.staticfiles import StaticFiles
    from starlette.datastructures import Headers

    assets = StaticFiles(directory=DIST, html=True)

    async def serve(scope, receive, send):
        if scope["type"] != "http":
            return await app(scope, receive, send)
        origins = Headers(scope=scope).getlist("origin")
        if origins and origins != [origin]:
            return await Response(status_code=403)(scope, receive, send)
        path = scope["path"]
        if path == "/api" or path.startswith("/api/"):
            return await app(scope, receive, send)
        # Serve only exported assets. Do not mount the API under the static fallback.
        from starlette.exceptions import HTTPException

        try:
            await assets(scope, receive, send)
        except HTTPException as e:
            return await Response(status_code=e.status_code)(scope, receive, send)

    return serve


def run():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("command", choices=["preflight", "check", "worker", "start"])
    cli.add_argument(
        "--allow-inference",
        action="store_true",
        help="Separate operator authorisation required",
    )
    args = cli.parse_args()
    require(
        args.command != "preflight" or not args.allow_inference,
        "Preflight always runs provider-off.",
    )
    profile, port, origin = configuration(allow_inference=args.allow_inference)
    require(args.command != "worker" or profile == "full", "No worker in pilot mode.")
    if args.command != "preflight":
        services(profile, running=args.command == "check")
    print(
        json.dumps(
            dict(
                command=args.command,
                profile=profile,
                configuration="passed",
                provider=credential_status()["status"],
                inference=args.allow_inference,
                services="unchecked" if args.command == "preflight" else "reachable",
            )
        ),
        flush=True,
    )
    if args.command == "worker":
        from .runtime_worker import MonolithWorker
        from redis import Redis

        worker = MonolithWorker(
            ["monolith"], connection=Redis.from_url(os.environ["REDIS_URL"])
        )
        worker.work(logging_level="WARNING")
    if args.command == "start":
        import uvicorn

        host = "127.0.0.1" if urlsplit(origin).hostname in LOCAL else "0.0.0.0"
        uvicorn.run(
            gateway(origin),
            host=host,
            port=port,
            proxy_headers=False,
            access_log=False,
            ws="none",
        )


if __name__ == "__main__":
    try:
        run()
    except Blocked as exc:
        sys.exit("BLOCKED · " + str(exc))
    except Exception as exc:
        sys.exit(
            f"BLOCKED · Check configuration, credentials, migrations and private service availability ({type(exc).__name__})."
        )
