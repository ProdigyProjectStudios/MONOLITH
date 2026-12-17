r"""Separate authenticated test workspace for owner-authorised live AI checks.

All live model checks run here, never in the public demo, the server demo or a
guest invitation. Each run starts a fresh API process with:

- its own tenant (`live-ai-test`), separate from `northstar` and every guest tenant;
- a named administrator (`test-admin`) and a named analyst (`test-analyst`), with
  random bearer tokens generated for this run and never printed or committed;
- a disposable SQLite database in a private temporary directory, deleted on exit.

Usage (from the repository root, with the API's Python environment):

  # Authenticated workspace for manual inspection, model calls OFF:
  .pythonlibs/bin/python scripts/live-ai-workspace.py serve

  # Capped live checks (2 model calls), owner authorisation required:
  .pythonlibs/bin/python scripts/live-ai-workspace.py check --confirm-paid-calls

The model credential is read only from the server environment: either the
Replit-managed pair (AI_INTEGRATIONS_OPENAI_API_KEY + AI_INTEGRATIONS_OPENAI_BASE_URL)
or the owner's OPENAI_API_KEY / OPENAI_API_KEY_FILE secret. The switches
MONOLITH_TEAM_AI and MONOLITH_MODEL_CALLS_ENABLED are set only on the child API
process of a confirmed `check`; the parent environment is never changed.

Every attempted call is counted in generated-artifacts/live-ai/ledger.json
(git-ignored) before it is sent. A run is refused if it could take the total
across all runs past the owner's limit of 20 calls.
"""

import argparse
import signal
import json
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import time
from datetime import UTC, datetime
from pathlib import Path

import httpx

ROOT = Path(__file__).resolve().parents[1]
LEDGER = ROOT / "generated-artifacts/live-ai/ledger.json"
TOKENS = ROOT / ".secrets/live-ai-workspace"
OWNER_LIMIT = 20
TENANT = "live-ai-test"
ADMIN, ANALYST = "test-admin", "test-analyst"
# Owner-authorised limit per check run: one team draft and one expert discussion.
CHECK_CALLS = 2
MODEL_ENV = (
    "AI_INTEGRATIONS_OPENAI_API_KEY",
    "AI_INTEGRATIONS_OPENAI_BASE_URL",
    "OPENAI_API_KEY",
    "OPENAI_API_KEY_FILE",
    "OPENAI_BASE_URL",
)


def fail(message):
    print("live-ai-workspace: " + message, file=sys.stderr)
    sys.exit(2)


def credential_source():
    if os.getenv("OPENAI_API_KEY_FILE") or os.getenv("OPENAI_API_KEY", "").strip():
        return "owner"
    if os.getenv("AI_INTEGRATIONS_OPENAI_API_KEY") and os.getenv(
        "AI_INTEGRATIONS_OPENAI_BASE_URL"
    ):
        return "replit"
    return None


def ledger():
    if LEDGER.exists():
        return json.loads(LEDGER.read_text())
    # Counts in this file alone cannot establish usage in another environment.
    return {"owner_limit": OWNER_LIMIT, "prior_calls": 0, "runs": []}


def used(book):
    return book["prior_calls"] + sum(r["calls_attempted"] for r in book["runs"])


def save(book):
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    LEDGER.write_text(json.dumps(book, indent=2) + "\n")


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start(workdir, port, *, model, static):
    tokens = {ADMIN: secrets.token_urlsafe(32), ANALYST: secrets.token_urlsafe(32)}
    identities = {
        TENANT: {
            ADMIN: {"role": "admin", "token": tokens[ADMIN]},
            ANALYST: {"role": "analyst", "token": tokens[ANALYST]},
        }
    }
    env = {
        k: v
        for k, v in os.environ.items()
        if not k.startswith(("MONOLITH_", "TENANT_")) and k != "DATABASE_URL"
    }
    env.update(
        MONOLITH_ENV="production",
        MONOLITH_SEED_DEMO="0",
        DATABASE_URL=f"sqlite:///{workdir}/live-ai-test.db",
        TENANT_IDENTITIES=json.dumps(identities),
        MONOLITH_RATE_LIMIT_PER_MINUTE="0",
        MONOLITH_TEAM_AI="1" if model else "0",
        MONOLITH_MODEL_CALLS_ENABLED="1" if model else "0",
        OPENAI_MAX_CALLS_PER_RUN="1",
        OPENAI_MAX_OUTPUT_TOKENS_PER_CALL=os.getenv("OPENAI_MAX_OUTPUT_TOKENS_PER_CALL", "1200"),
        OPENAI_MAX_OUTPUT_TOKENS_PER_RUN="4000",
        HOST="127.0.0.1",
        PORT=str(port),
    )
    if model:
        # Never enable unrelated paths with the switches for this two-call check.
        for key in ("MONOLITH_INPUT_TOKENS_PER_CALL","MONOLITH_INFERENCE_BUDGET_USD",
                    "MONOLITH_VALIDATION_PRIOR_CALLS"):
            env[key] = os.environ[key]
        env["MONOLITH_VALIDATION_CALL_LIMIT"] = str(int(env["MONOLITH_VALIDATION_PRIOR_CALLS"]) + CHECK_CALLS)
        env["MONOLITH_INFERENCE_WORKFLOWS"] = "draft,expert"
    if not model:
        for name in MODEL_ENV:
            env.pop(name, None)
    if static:
        cmd = [sys.executable, str(ROOT / "scripts/preview-team.py")]
    else:
        cmd = [
            sys.executable, "-m", "uvicorn", "monolith.main:app",
            "--host", "127.0.0.1", "--port", str(port), "--no-access-log",
        ]
    proc = subprocess.Popen(
        cmd, cwd=ROOT / "apps/api", env=env,
        stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
    )
    base = f"http://127.0.0.1:{port}"
    for _ in range(120):
        if proc.poll() is not None:
            fail("the test workspace API exited during start-up.")
        try:
            if httpx.get(base + "/api/health", timeout=1).is_success:
                return proc, base, tokens
        except httpx.HTTPError:
            pass
        time.sleep(0.5)
    proc.terminate()
    fail("the test workspace API did not start.")


def bearer(token):
    return {"Authorization": "Bearer " + token}


def expect(response, status, label):
    if response.status_code != status:
        fail(f"{label}: expected HTTP {status}, got {response.status_code}.")
    return response.json() if response.content else None


def _interrupt(signum, frame):
    raise KeyboardInterrupt


def serve(args):
    # Treat SIGTERM like Ctrl+C so the token files are always removed.
    signal.signal(signal.SIGTERM, _interrupt)
    if credential_source() is None:
        print("No model credential is configured. Model calls are off either way.")
    with tempfile.TemporaryDirectory(prefix="monolith-live-ai-") as workdir:
        proc, base, tokens = start(workdir, args.port, model=False, static=True)
        TOKENS.mkdir(mode=0o700, parents=True, exist_ok=True)
        for actor, token in tokens.items():
            path = TOKENS / f"{actor}.token"
            path.write_text(token + "\n")
            path.chmod(0o600)
        print(f"Authenticated test workspace on {base} · tenant {TENANT}", flush=True)
        print(f"Sign in with the token in {TOKENS.relative_to(ROOT)}/{ADMIN}.token", flush=True)
        print("Model calls are OFF in this mode. Press Ctrl+C to stop and discard it.", flush=True)
        try:
            proc.wait()
        except KeyboardInterrupt:
            pass
        finally:
            proc.terminate()
            for path in TOKENS.glob("*.token"):
                path.unlink()


def check(args):
    source = credential_source()
    if source is None:
        fail("no server-side model credential. Configure Replit-managed OpenAI or OPENAI_API_KEY.")
    if not args.confirm_paid_calls:
        fail(f"this run may make {CHECK_CALLS} paid model calls. Re-run with --confirm-paid-calls.")
    book = ledger()
    sys.path.insert(0,str(ROOT / "apps/api"))
    from monolith import inference
    try:
        prior = int(os.environ["MONOLITH_VALIDATION_PRIOR_CALLS"])
        if prior < used(book) or prior + CHECK_CALLS > OWNER_LIMIT:
            raise ValueError
        policy = inference.policy(workflows="draft,expert", limit=prior+CHECK_CALLS)
        output = int(os.getenv("OPENAI_MAX_OUTPUT_TOKENS_PER_CALL", "1200"))
        if not 1 <= output <= 32000 or policy.cap < CHECK_CALLS * policy.cost(policy.inputs, output):
            raise ValueError
    except (ValueError, KeyError, inference.InvestigationError):
        fail("verify all historical calls, remaining allowance and exact pricing before testing.")
    run = {
        "started": datetime.now(UTC).isoformat(timespec="seconds"),
        "credential": source,
        "model": os.getenv("OPENAI_MODEL") or "gpt-4.1-mini",
        "calls_attempted": 0,
        "results": {},
    }
    book["prior_calls"] += prior-used(book)
    book["runs"].append(run)
    save(book)
    with tempfile.TemporaryDirectory(prefix="monolith-live-ai-") as workdir:
        proc, base, tokens = start(workdir, free_port(), model=True, static=False)
        try:
            with httpx.Client(base_url=base, timeout=120) as http:
                admin, analyst = bearer(tokens[ADMIN]), bearer(tokens[ANALYST])
                # Opt-in is administrator-only, even with every switch on.
                if not expect(http.get("/api/team", headers=admin), 200, "admin workspace")["ai"]:
                    fail("the configured model is not available to the administrator.")
                if expect(http.get("/api/team", headers=analyst), 200, "analyst workspace")["ai"]:
                    fail("the configured model is visible to a non-administrator.")
                created = expect(
                    http.post(
                        "/api/team/projects", headers=analyst,
                        files={"files": ("brief.txt", b"Fictional tenancy advice charity. Make it easier for renters to find advice and get in touch.")},
                        data={"name": "Live check", "owner": "Test", "pages": "Home,Contact", "deadline": "2030-04-04"},
                    ),
                    200, "create project",
                )
                pid = created["id"]
                url = f"/api/team/projects/{pid}"

                def revision():
                    team = expect(http.get("/api/team", headers=admin), 200, "workspace")
                    return next(p for p in team["projects"] if p["id"] == pid)

                expect(
                    http.post(url + "/run", headers=analyst, json={"revision": revision()["revision"], "provider": "agent", "step": "scope"}),
                    403, "analyst model draft",
                )
                # 1 · Team draft: one model call, saved for human review.
                run["calls_attempted"] += 1
                save(book)
                started = time.perf_counter()
                http.post(url + "/run", headers=admin, json={"revision": revision()["revision"], "provider": "agent", "step": "scope"})
                node = revision()["nodes"]["scope"]
                version = node["versions"][-1] if node["versions"] else {}
                run["results"]["team_draft"] = {
                    "state": node["state"],
                    "provider": version.get("provider"),
                    "unapproved": "decision" not in version,
                    "characters": len(version.get("text", "")),
                    "seconds": round(time.perf_counter() - started, 1),
                }
                # 2 · Expert discussion: one model call, answer must cite request records.
                run["calls_attempted"] += 1
                save(book)
                started = time.perf_counter()
                r = http.post(
                    url + "/expert/ask", headers=admin,
                    json={"revision": revision()["revision"], "step": "scope", "cursor": "", "question": "Who is the primary audience, and what is still unconfirmed?", "provider": "agent"},
                )
                turn = (r.json().get("turns") or [{}])[-1] if r.is_success else {}
                run["results"]["expert_discussion"] = {
                    "http": r.status_code,
                    "provider": turn.get("provider"),
                    "citations": len(turn.get("citations", [])),
                    "characters": len(turn.get("answer", "")),
                    "seconds": round(time.perf_counter() - started, 1),
                }
        finally:
            proc.terminate()
            try:
                proc.wait(10)
            except subprocess.TimeoutExpired:
                proc.kill()
    run["finished"] = datetime.now(UTC).isoformat(timespec="seconds")
    draft, expert = run["results"]["team_draft"], run["results"]["expert_discussion"]
    run["passed"] = (
        draft["state"] == "review" and draft["provider"] == "agent" and draft["unapproved"]
        and expert["http"] == 200 and expert["provider"] == "agent" and expert["citations"] > 0
    )
    save(book)
    print(json.dumps(run, indent=2))
    print(f"Calls used: {used(book)} of {OWNER_LIMIT}. Test database discarded.")
    sys.exit(0 if run["passed"] else 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    s = sub.add_parser("serve", help="authenticated test workspace, model calls off")
    s.add_argument("--port", type=int, default=9030)
    c = sub.add_parser("check", help="capped live model checks")
    c.add_argument("--confirm-paid-calls", action="store_true")
    sub.add_parser("status", help="show the call ledger")
    args = parser.parse_args()
    if args.command == "status":
        book = ledger()
        print(f"Local record only: {used(book)} attempts. Verify all other environments separately.")
        return
    if args.command == "check":
        import fcntl
        LEDGER.parent.mkdir(parents=True, exist_ok=True)
        with LEDGER.with_suffix(".lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            check(args)
    else:
        serve(args)


if __name__ == "__main__":
    main()
