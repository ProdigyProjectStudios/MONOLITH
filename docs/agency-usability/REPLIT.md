# MONOLITH v9.6 · Replit handoff

Replit has two tasks on `feature/executive-agency-v96` — connect the existing model provider and refine the existing interface. Fetch the latest branch before starting. Keep the current Next.js workspace, FastAPI service, approvals, schedules, commercial calculations, authentication and private preview behaviour. Keep main separate. Leave deployment and live provider tests to the owner.

## Connect the existing AI path

1. Use [the shared workspace instructions](../../HANDOVER.md#named-users) with a disposable test tenant and named administrator. Keep the public rehearsal and server demo deterministic. A ChatGPT or Cloud sign-in grants no model API access.
2. Follow `apps/api/monolith/runtime_config.py` and `team_agents.py`. Configure server secrets for `OPENAI_MODEL` and either `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE`. Leave `OPENAI_BASE_URL` unset for the standard endpoint. Keep `MONOLITH_TEAM_AI` and `MONOLITH_MODEL_CALLS_ENABLED` off until the owner authorises a controlled model test. The second switch affects other model paths too. Never expose a key to Next.js, logs, screenshots or Git.
3. Exercise the existing provider boundary with a mock first. The administrator’s **Use configured model** action runs the ready batch after confirmation. A single **Prepare** uses the local template. The model path supports discovery, brand, positioning, creative, search and copy. Verify that every generated draft remains unapproved and that a failed attempt is recoverable. Preserve the one-call limit per model draft, tool and tracing restrictions, and opt-in handling.
4. Retain the separate Studio investigation path and the loopback-only rehearsal suggestion path. Keep Gmail, Drive, Asana, client accounts and external delivery outside this assignment.

## Refine the existing visuals

Work in the current components and CSS modules. Preserve the typography, mint accents, navigation, motion, particle fields, Handoff Atlas, topology and text alternatives. Keep decisions and actions legible before field exploration. Use [the captures](README.md#acceptance-captures) and repeat the [browser checks](../../HANDOVER.md#verification-and-code-map) with desktop, tablet and phone widths. Verify keyboard focus, expanded fields, 2D fallback, long names, validation messages and review feedback.

## Existing Expert Intelligence implementation

The [expert workflow](EXPERT.md) is implemented. Both the draft and discussion paths use `AgentProvider` in `team_agents.py`. Credentials, feature switches and the existing call budget apply to both. Keep the one-call limit, disabled tool access and tracing controls. **Ask configured model** is visible only to a named administrator with a configured provider. The response contract is a JSON object with a plain-text `answer` and a nonempty `refs` array drawn from the request records. Preserve the server's checks for unexpected references, stale revisions and newer messages.

Check the disabled path with local project search first. Run the synthetic provider tests in `apps/api/tests/test_team_expert.py` before an owner-authorised live check. Verify that only approved guidance reaches the draft adapter, that a model answer stays in the discussion, and that no guest or public demo can invoke the provider.

Codex owns the product workflows, expert memory, evidence retrieval, recommendations, evaluations, guest access, permissions and release logic. Keep changes confined to the provider connection and visual refinement. Do not send invitations, add accounts, enable paid inference or deploy during this handoff.

## Replit pass · results

**Provider connection.** `runtime_config.py` now also recognises a Replit-managed OpenAI credential (`AI_INTEGRATIONS_OPENAI_API_KEY` with `AI_INTEGRATIONS_OPENAI_BASE_URL`). It is used only when no explicit `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE` is set, the managed key is only ever sent to the managed endpoint (an `OPENAI_BASE_URL` override is ignored for it), and credential status reports the source as `replit`. Nothing else changed: both `MONOLITH_TEAM_AI` and `MONOLITH_MODEL_CALLS_ENABLED` stay off by default, the one-call limit, tool and tracing restrictions and administrator-only `models:run` are untouched, and guests and the public demo cannot reach the provider. Synthetic-provider tests cover the managed path (`test_live_runtime.py::test_replit_managed_openai_is_server_side_and_never_mixed`, `test_team_expert.py::test_replit_managed_provider_is_opt_in_and_admin_only`). No live calls were made: the Replit-managed OpenAI connection was not available in this workspace, so the owner-authorised capped live check remains open.

**Visual refinement.** Executive intelligence is now a command centre: delivery decisions first, then measured operations. Every figure carries an evidence basis. Measured and reconciled values use a solid teal register; forecasts and simulations use a dashed amber register (`Basis.tsx`). Agency operations gains a calmer context bar, segmented view tabs, a project hero with the forecast release marked as forecast, status dots in My Work and the deliverable list, a document-style draft editor, a distinct approval panel, pass/blocked/advisory markers on quality checks, and a focused guest entry. All changes are confined to the Executive and Agency components and `Executive.module.css`; other views are unchanged.

**Running on Replit.** Pytest must run as `python -m pytest` with `DATABASE_URL` unset and `CHROMIUM_PATH` set (the console-script wrapper breaks the isolated PDF subprocess). Browser suites expect `scripts/preview-team.py` on port 3000 with a fresh seeded demo; `scripts/seed-team-demo.py` accepts `MONOLITH_SEED_ORIGIN`. The journey suite accepts `MONOLITH_TEST_PYTHON`.

## Replit handoff to Astra · frozen state

All further dashboard redesign and feature engineering transfers to **Astra**. Replit is reserved for final runtime integration, owner-authorised live AI validation, and hosting. Nothing has been merged to `main` and nothing has been published/deployed.

### 1. Branch & commit locations (GitHub `ProdigyProjectStudios/MONOLITH`)
- `main`: untouched at `8967b1246b12116f88422bcad9f74057eccf9f06` (original v9.6 baseline).
- `feature/executive-agency-v96`:
  - Codex base commit: `285d37a0dea5a384c5bdd7d73aaf5e47f011cdcd`
  - Replit Task #5 commit: `667dbfe01c87c56bcb1c28f4c643abe8584153a7` (Executive/Agency visual polish + `Basis.tsx` + Replit-managed OpenAI credential support in `runtime_config.py`/`live_receipts.py` + synthetic tests)
  - Replit post-merge preview fix + initial handoff commit: `49fb2164c8bf75b27bcfa7838d0bca36ed04d817` (`apps/web/app/layout.tsx`, `scripts/post-merge.sh`, initial Astra handoff docs)
  - Replit Task #6 preservation commit: pushed directly following `49fb216` on `feature/executive-agency-v96` (all 9 files merged from Task #6 + this updated handoff record).

### 2. Everything completed in Replit (Tasks #5 & #6 + post-merge preview fixes)
- **Provider configuration & platform-wide coverage (`apps/api/monolith/runtime_config.py`, `live_receipts.py`, `agency_model.py`, `apps/api/tests/test_managed_provider_coverage.py`):**
  - Recognises Replit-managed OpenAI credentials (`AI_INTEGRATIONS_OPENAI_API_KEY` + `AI_INTEGRATIONS_OPENAI_BASE_URL`) as a fallback when explicit `OPENAI_API_KEY` / `OPENAI_API_KEY_FILE` are unset.
  - Managed key is never combined with custom `OPENAI_BASE_URL`; `credential_status()` reports `source: "replit"`.
  - Task #6 hardened `apps/api/monolith/agency_model.py` so loopback-only rehearsal suggestions never activate under Replit-managed credentials (`not replit_managed()` and `openai_base_url() == os.getenv("OPENAI_BASE_URL", "")`).
  - Task #6 added `apps/api/tests/test_managed_provider_coverage.py` (368 lines) covering all model-enabled API paths, opt-in switches, and isolation rules against a synthetic provider.
  - Preserved all safeguards: `MONOLITH_MODEL_CALLS_ENABLED` and `MONOLITH_TEAM_AI` remain off by default, one-call draft budget, tools/tracing disabled, admin-only `models:run`, and deterministic public demo / server demo / guest tenants.
- **Separate authenticated test workspace (`scripts/live-ai-workspace.py` — Task #6):**
  - Added `scripts/live-ai-workspace.py` (305 lines) to launch an isolated authenticated tenant (`live-ai-test`) with named `test-admin` and `test-analyst` actors, ephemeral random bearer tokens (never printed or committed), a disposable temp SQLite database deleted on exit, and a local git-ignored call ledger (`generated-artifacts/live-ai/ledger.json`) enforcing the owner's 20-call cap (`check --confirm-paid-calls`).
- **Visual refinement (Tasks #5 & #6):**
  - Task #5 added `apps/web/components/Basis.tsx` and styling updates in `Executive.module.css` with light markup edits in Executive and Agency components.
  - Task #6 added a further polish pass in `apps/web/components/Executive.module.css`, `Executive.tsx`, `GuestWorkspace.tsx`, `TeamPriorities.tsx`, `TeamWorkspace.tsx`, and `WorkspaceMotion.tsx`. All subsequent dashboard redesign and architecture ownership now belongs to Astra.
- **Replit dev-preview fixes (main workspace, post-merge):**
  - `apps/web/app/layout.tsx`: sets `<html data-runtime="production">` only when `NEXT_PUBLIC_MONOLITH_RUNTIME=production` is set (used exclusively in the Replit dev workflow where `/api` routes to the local FastAPI service); static builds remain `data-runtime="showcase"`.
  - `scripts/post-merge.sh`: added `(cd apps/api && uv sync --frozen)` so the FastAPI Python environment in `.pythonlibs` stays synced after merges.
  - Verified live dev preview renders both Executive Intelligence (showing Birch & Reed Law, Eastmere Arts, Moss & Field) and Agency Operations (`/?agency=team#agency-operations`) against the FastAPI demo service on port 8000.

### 3. Outstanding AI integration requirements
- **Audit of existing model call paths in `apps/api/monolith/`:**
  - `team_agents.py` (agency drafts + Expert Intelligence discussions) — routes through `live_receipts.connection()` → `runtime_config`, gated by `MONOLITH_TEAM_AI=1` and `MONOLITH_MODEL_CALLS_ENABLED=1`.
  - `intelligence.py` (report AI synthesis) — routes through `live_receipts.connection()` → `runtime_config`, gated by `MONOLITH_MODEL_CALLS_ENABLED=1`.
  - `investigator.py` / `investigation_api.py` (Studio live investigations) — routes through `live_receipts.connection()` → `runtime_config`, gated by `MONOLITH_MODEL_CALLS_ENABLED=1`.
  - `agency_model.py` (optional loopback rehearsal suggestions) — intentionally restricted to `http://127.0.0.1:PORT/v1` via `MONOLITH_AGENCY_LOCAL_MODEL=1` + `OPENAI_BASE_URL` + `MONOLITH_MODEL_CALLS_ENABLED=1` (keep isolated from hosted credentials).
  - `provider_entrypoint.py` — injects `OPENAI_API_KEY` from `openai_secret()`; does not currently export `OPENAI_BASE_URL` if invoked with Replit-managed credentials outside `live_receipts.connection()`.
- **No live provider credential is currently configured in Replit:**
  - Replit AI Integrations for OpenAI (`AI_INTEGRATIONS_OPENAI_*`) was not provisioned/available in this Repl, and no `OPENAI_API_KEY` secret is set.
  - **Zero live OpenAI calls have been made.** The owner-authorised live validation (capped at 20 total calls across all paths) remains open.
- **Separate authenticated test workspace still needed:**
  - A dedicated test tenant, named administrator (`TENANT_IDENTITIES` with `admin` role / `models:run` permission), and disposable SQLite database must be configured at validation time — separate from `MONOLITH_TEAM_DEMO=1` and guest namespaces — to execute the capped live validation once an operator supplies `OPENAI_API_KEY`.

### 4. Runtime configuration & environment variables
- **Frontend (`apps/web`):**
  - `NEXT_PUBLIC_MONOLITH_RUNTIME`: set to `production` **only** in the Replit dev workflow so same-origin `/api` calls hit the FastAPI service. Must remain unset for static production exports (`npm run build` → `"showcase"`).
  - `NEXT_PUBLIC_API_URL`: optional explicit API origin override in browser-showcase mode.
- **Backend (`apps/api/monolith`):**
  - `DATABASE_URL`: SQLite path for local/Replit dev (`sqlite:///../../generated-artifacts/team-demo.db`); unset when running `pytest`.
  - `MONOLITH_ENV`: `development` (default) or `production` (enables strict tenant auth and default rate limits).
  - `MONOLITH_TEAM_DEMO`: `1` only for disposable fictional dev databases; must be `0`/unset for authenticated or live-AI runs.
  - `TENANT_IDENTITIES`: JSON map of named tenants, actors, roles, and bearer tokens for authenticated workspaces.
  - `MONOLITH_MODEL_CALLS_ENABLED`: global master switch for live model calls (`0` by default; must be `1` for any live call).
  - `MONOLITH_TEAM_AI`: enables team draft + Expert Intelligence model calls (`0` by default; requires `MONOLITH_MODEL_CALLS_ENABLED=1`).
  - `MONOLITH_AGENCY_LOCAL_MODEL`: enables loopback-only rehearsal suggestions (`0` by default; requires loopback `OPENAI_BASE_URL`).
  - `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE`: operator-supplied OpenAI credential (preferred over Replit-managed vars).
  - `OPENAI_BASE_URL`: optional endpoint override (defaults to `https://api.openai.com/v1`; ignored when using Replit-managed vars).
  - `OPENAI_MODEL`: model ID override (currently falls back to `gpt-4.1-mini` across modules).
  - `OPENAI_MODEL_PRICING_JSON`: optional JSON pricing table used by `live_receipts.py` for cost tracking.
  - `AI_INTEGRATIONS_OPENAI_API_KEY` & `AI_INTEGRATIONS_OPENAI_BASE_URL`: Replit-managed OpenAI vars (not currently provisioned in this Repl).
  - `CHROMIUM_PATH`: `/repl/tools/bin/chromium` on Replit (required for website QA and browser test suites).
  - `MONOLITH_SEED_ORIGIN`: target API origin for `scripts/seed-team-demo.py` (e.g. `http://127.0.0.1:8000`).
  - `MONOLITH_TEST_PYTHON`: Python executable override for journey scripts.
  - `MONOLITH_SEED_DEMO`, `MONOLITH_AUDIT_RETENTION_DAYS`, `MONOLITH_RATE_LIMIT_PER_MINUTE`, `MONOLITH_OAUTH_ORIGIN`, `MONOLITH_CONNECTOR_KEY`, `MONOLITH_QA_RUNNER`: operational knobs preserved unchanged.

### 5. Unfinished / unverified work & Task #6 finalisation
- **Task #6 ("Platform-wide AI, live test workspace and design pass"):**
  - Finalised and merged into the Replit workspace (local merge commit `e85c3822c45433c17199756a9dbb2b6022a3e451`), and all 9 changed files (`apps/api/monolith/agency_model.py`, `apps/api/tests/test_managed_provider_coverage.py`, `apps/web/components/Executive.module.css`, `Executive.tsx`, `GuestWorkspace.tsx`, `TeamPriorities.tsx`, `TeamWorkspace.tsx`, `WorkspaceMotion.tsx`, `scripts/live-ai-workspace.py`) have been preserved on `feature/executive-agency-v96`.
  - No active background tasks remain running in Replit.
- **Unverified / open items handed off:**
  - Live AI validation (capped at 20 calls via `scripts/live-ai-workspace.py check --confirm-paid-calls`) has **not** run because no live OpenAI credential (`OPENAI_API_KEY` or Replit-managed OpenAI) was provisioned in this workspace.
  - Full `pytest` and loopback browser suites were not re-run after finalising Task #6 and freezing Replit work per the owner's stop-immediately instruction.
  - Full dashboard UX/architecture redesign of Executive Intelligence and Agency Operations transfers to Astra.

### 6. Remaining Replit-specific configuration (stays inside Replit, excluded from GitHub)
- `artifacts/monolith-web/.replit-artifact/artifact.toml`: path router sending `/` → Next dev on `:3000` (`NEXT_PUBLIC_MONOLITH_RUNTIME=production`) and `/api` → Uvicorn FastAPI on `:8000` (`MONOLITH_TEAM_DEMO=1`, `DATABASE_URL=sqlite:///../../generated-artifacts/team-demo.db`, `CHROMIUM_PATH=/repl/tools/bin/chromium`); production service remains static export (`npm run build`, serving `dist/`).
- `.replit`, `replit.md`, `.agents/memory/`: workspace runtime and agent memory files deliberately kept out of GitHub.
- `generated-artifacts/team-demo.db`: local disposable SQLite database seeded via `scripts/seed-team-demo.py`.
- Python virtualenv path on Replit: `UV_PROJECT_ENVIRONMENT=/home/runner/workspace/.pythonlibs` (run tests via `.pythonlibs/bin/python -m pytest` with `env -u DATABASE_URL`).
- `apps/web/next.config.mjs`: already on GitHub; keeps `allowedDevOrigins` for `*.replit.dev` preview HMR.
