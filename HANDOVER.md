# Executive Intelligence and Agency Operations

## Resume here · agency usability checkpoint

The user paused development for a GitHub handoff. Continue on **feature/executive-agency-v96** only. Fetch and verify the latest remote HEAD, preserve any newer work, and read AGENTS.md, [the current brief](docs/agency-usability/BRIEF.md) and [the eight first-use walkthroughs](docs/agency-usability/README.md). The starting point for this pass was f9686c4, including the private preview session fix and the earlier production expansion. Main remained at 8967b124. No merge, permanent deployment, DSP data, paid calls or real external actions.

**Current state is work in progress.** The new experience is implemented in source and has yet to pass release checks. The old running preview may still serve an earlier build. A fresh chat should rebuild and restart both frontend and API on a disposable database using the commands below. Never transfer session cookies, API credentials or project data via Git. No sign-in is needed to pick up the code.

1. Re-run typecheck and the build. The first typecheck flagged TS2345 for the team tab name. A View cast was applied in TeamWorkspace.tsx after that run. Verify it and prefer a typed tab list. The API suite and build were still in progress at the pause. Run the full suites in Verification and code map, the preview session test and the archive reader regression. Confirm the new assignment tests in apps/api/tests/test_team.py.
2. Start the synthetic demo and separate authenticated test server. Inspect the new UI at desktop, tablet and phone widths with keyboard, WebGL and fallback rendering. Test every journey in the brief, add browser regression coverage and capture representative screenshots. Previous test results below apply to earlier commits. No post-change screenshots were captured before this checkpoint.
3. Check project-specific URL restoration and back navigation, stale project links, assignment across named accounts, edit protection when switching tabs, visible feedback after save or rejection, approval sequencing and reload. Watch for duplicate project headings in the portfolio and check existing strict Playwright locators. Confirm calculated capacity delays and forecast assumptions. Close any gaps found in the eight-role audit.
4. For final verification create a new temporary owner preview, check the workspace and team API requests in an authenticated browser, then both Executive Intelligence and Agency Operations. The earlier external check stopped at the OpenAI sign-in screen. Do not rely on a previous preview URL, an old authenticated session or a local cookie regression alone. Live provider and real-user validation remain outstanding.

**New code map** · apps/web/lib/teamWork.ts derives readiness, dependencies, URL targets, specialist methods and versioned approved inputs. MyWork.tsx, TeamPriorities.tsx and WorkContext.tsx share them with TeamWorkspace.tsx and TeamExecution.tsx. Assignment is stored per node, audited under a project revision and distinct from access control. Only a pool name matching an assignee reserves that operator. Other work uses generalist capacity. The optional step on the run request selects one ready deliverable. Existing batch and retry paths remain. No expert chat or model responses are simulated.

## Shared workspace and temporary preview

The feature branch extends the existing Next export, FastAPI service, SQLAlchemy record store and role middleware. Use Executive intelligence → Team workspace for the shared path. **Agency portfolio** opens the original fictional rehearsal. Both run inside the v9.6 workspace.

Use Node 24, Python 3.12 or 3.13, uv, npm and Chromium. Run from the repository root. Set CHROMIUM_PATH if Chromium is outside /usr/bin/chromium.

```sh
npm ci
(cd apps/api && uv sync --frozen)
npm run typecheck
npm run build
MONOLITH_TEAM_DEMO=1 DATABASE_URL=sqlite:///./team-demo.db apps/api/.venv/bin/python scripts/preview-team.py
```

In a second terminal, optionally run `apps/api/.venv/bin/python scripts/seed-team-demo.py` on an empty local demo. It creates three fictional projects and two initial drafts. No sign-offs or actual savings are seeded. The preview serves the static export with the same runtime flag as the existing production gateway. Open the root with the fragment `#executive-intelligence`. Use `?agency=team#agency-operations` for direct access. This helper is for temporary testing. Keep demo databases separate from authenticated data.

### Checking a private preview

With the demo running, run `node scripts/test-preview-session.mjs` from the repository root. This Chromium regression puts the existing app behind a local gateway that requires an HttpOnly session cookie for HTML, static assets and API reads. It covers every workspace, the Northstar replay catalog, team mode, reloads and recovery after a simulated gateway 401. A direct request to port 3000 alone cannot test this constraint. The real hosted link also requires the owner's active preview session.

Keep Fetch credentials set to `same-origin` for the workspace client. The host can authenticate the preview session while MONOLITH still checks its own named bearer separately. Cross-origin API requests must never inherit these cookies. Static archives must never receive the workspace bearer. If updating a running preview, reopen the link to fetch the latest client bundle.

### Named users

Disable MONOLITH_TEAM_DEMO, set MONOLITH_ENV=production, set MONOLITH_SEED_DEMO=0 for an empty organisation, configure DATABASE_URL for a durable store and inject TENANT_IDENTITIES as JSON. Each tenant key maps distinct actor names to objects with a unique random token and a role. Never commit actual credentials. Use the existing workspace login. The bearer is kept for the tab session. The team API rejects legacy shared tokens.

| Role | Authority |
| --- | --- |
| viewer | Read the tenant portfolio, evidence, versions and packages |
| analyst | Upload, estimate, record time, run local steps, edit and propose |
| approver | Review current drafts, authorise release, reconcile time and decide proposals |
| admin | All of the above plus pool settings, accounts and enabled model calls |

Any named role can read all projects within its tenant. Project-level secrecy requires separate tenants. A proposal author cannot authorise their own external action. A newer revision rejects stale edits. Other devices check for updates every 12 seconds and prompt before replacing an open form. Authenticated use requires HTTPS and secure secret injection. Provide encrypted database storage and backups for client files. Only connector secrets are encrypted inside the application.

### End-to-end use

1. **Intake** accepts up to six documents per set, 4 MiB each. Use readable PDF (60 pages maximum), DOCX, Markdown, plain text, CSV, JSON, SRT or VTT. Scanned documents need OCR first. Preserve originals and SHA-256 digests. Source sets contribute up to 6,000 characters apiece. **Evidence** lets you replace a brief, brand set, transcript or SEO research.
2. **Schedule** uses the shared weekday pool. Administrators set people, daily hours and review windows. Deadlines prioritise work. The scheduler reserves active hours once, backfills gaps and prefers earliest finish then lighter load. It assumes generalists and no holidays. A project can require an earlier project's release before its build. A review consumes calendar capacity only. Dates are estimates.
3. **Commercial value** starts with planning assumptions. Set fees, active hours by task, departmental labour rates, other delivery costs, comparative hours and an optional total delivery cost baseline. Enter a completed comparison reference only when measured. Rates and baselines lock when the first time entry posts. Forecast hours are the greater of planned hours and logged hours plus outstanding work per department. Logged time requires a work reference. After release, reconcile revenue, expenses and all effort, including any zero-hour departments. This closes the ledger.
4. Saved hours equal comparison hours less projected or reconciled active hours. Labour reduction uses the same rate on each side. Total delivery cost reduction uses the supplied comparison cost less labour and other costs. These two monetary measures overlap. Project profit equals revenue less delivery cost. A zero fee has no margin ratio. Missing inputs remain blank. Elapsed approval time includes nights and weekends. Actuals are operator-reconciled, without accounting-system verification or causal attribution.
5. **Execution** runs each ready wave in parallel. Approve saved versions separately. Reject with a reason, edit, or retry. Replacing positioning retains the independent sitemap and SEO versions. Earlier drafts, evidence and actor history remain visible. Attempt claims survive restart. Interrupted attempts become manually retryable after 150 seconds. The API executes during requests, so set appropriate timeouts. It has no separate unattended team worker.
6. Website production generates escaped static HTML from approved copy, search metadata and creative colour. Inspect the preview ZIP. Chromium runs offline against those saved pages. QA checks axe WCAG A/AA rules, three widths, links, metadata, form constraints, local load and byte budgets. A failed report blocks release. Fix inputs and regenerate. QA and launch must match the saved build digest. Forms are inert. Verify real submit destinations, public performance, consent, content, DNS, TLS and rollback separately. Release approval only authorises the ZIP.

### Provider configuration

Keep all credentials server-side. Set MONOLITH_OAUTH_ORIGIN to the exact HTTPS origin hosting both frontend and API. Register that origin plus `/api/team/oauth/callback` for each application. Provide MONOLITH_CONNECTOR_KEY using a separately stored Fernet key. Preserve it across restarts. Configure MONOLITH_GMAIL_CLIENT_ID and MONOLITH_GMAIL_CLIENT_SECRET, and the equivalent MONOLITH_DRIVE and MONOLITH_ASANA pairs. Use separate Google grants for mail and files. Keep callback query parameters out of proxy logs.

- Connections shows configuration and grants. Gmail uses gmail.metadata and gmail.send. Sync reads up to 25 message/thread identifiers. Drive uses drive.file and lists up to 25 app-visible files. Asana uses workspaces:read, tasks:read and tasks:write and reads up to 25 assigned tasks from each of the first five workspaces. Manual sync replaces the snapshot and deduplicates IDs. Disconnect deletes local access and cached metadata. Revoke the grant at the provider too.
- Approve the artifact, propose the exact Gmail recipient, Drive folder ID or Asana project ID, then have a different approver confirm delivery. Gmail only sends approved client communication. Only metadata reads retry automatically. Explicit refusals require a new proposal. Never replay a dispatching or unknown receipt. Verify with the provider before any further action. No external actions are possible in demo mode.
- Deterministic generation is the default. For a future authorised Replit connection, set MONOLITH_TEAM_AI=1, MONOLITH_MODEL_CALLS_ENABLED=1, OPENAI_MODEL and OPENAI_API_KEY or OPENAI_API_KEY_FILE in server secrets. Leave OPENAI_BASE_URL unset for the standard OpenAI endpoint. An administrator explicitly chooses the provider and confirms sharing selected excerpts and approved dependencies. The provider interface in team_agents.py wraps the existing bounded Agents SDK with tools and tracing off.
- For a container-based setup, add `-f compose.team.yaml` last to the existing Compose configuration. The optional API build inherits the worker's Python image and adds Chromium, Node and local QA dependencies. The ordinary Python-only image lacks the browser runner and fails QA closed. Check resource limits before use.

### Verification and code map

Run `(cd apps/api && uv run --frozen pytest -q)`, `node --test scripts/test-agency.mjs`, `MONOLITH_2D=1 node scripts/test-agency-browser.mjs` and the normal build. For the authenticated browser test, use these **loopback-only test values** with a fresh disposable database, then run `node scripts/test-team-browser.mjs` from another terminal.

```sh
PORT=9016 MONOLITH_ENV=production DATABASE_URL=sqlite:///./team-test.db \
TENANT_IDENTITIES='{"northstar":{"analyst":{"role":"analyst","token":"local-test-analysis"},"ops":{"role":"admin","token":"local-test-operations"}}}' \
apps/api/.venv/bin/python scripts/preview-team.py
```

- apps/api/monolith/team_store.py, team_api.py and team_intake.py implement the project lifecycle and evidence. access.py, settings.py and main.py integrate policy and routing.
- team_planning.py, team_agents.py, team_connectors.py and scripts/qa-agency.mjs implement planning, commercial calculations, providers, integrations and browser checks.
- apps/web/components/Workspace.tsx, Executive.tsx, ExecutiveField.tsx, Executive.module.css, TeamWorkspace.tsx, TeamExecution.tsx and TeamCommercial.tsx share the existing field and navigation. apps/web/lib/team.ts and client.ts bind the service.
- apps/api/tests/test_team.py, scripts/test-team-browser.mjs, scripts/preview-team.py and scripts/seed-team-demo.py cover verification and local use. compose.team.yaml and deploy/team-api.Dockerfile with its ignore file describe optional packaging.

## Original fictional workflow

### Run the standalone pilot

Use Node 24, npm, Chromium and Python 3.12 or 3.13 with uv. From the repository root run

```sh
npm ci
npm run prepare:runtime
npm run dev:web
```

Open `http://localhost:3000/#executive-intelligence`. Select a recommendation, then Evidence or Simulate. Business map, Operational twin, Continuous, Studio and Technical blueprint use the active workspace. Agency portfolio switches to `#agency-operations`. The standalone demo needs no credentials.

## Rehearse a launch

1. Select **Alder & Vale Law**. Its 22 September 2026 deadline is one calendar day ahead of the default feasible date. Select a delivery phase to inspect its hours. **90-second walkthrough** shares the Studio chapter timing and can be reset independently.
2. Open **Inspect evidence**. Compare the transcript, brand files and recorded handoffs. Rows 4 and 5 give a 48-hour elapsed brand approval interval. This historical interval is separate from the proposed review window.
3. Choose **Simulate delivery**. Expand a row to inspect predecessors. Try a seven-hour review window and apply it. The model uses a 09:00–17:00 weekday clock. Single-lane work can continue during cost review. Five review windows can overlap other work. Each forecast starts from the same kickoff. Only active hours are priced.
4. In **Execution**, enable the optional sitemap timeout, then **Generate launch package**. Approve scope to generate cost, positioning and sitemap. Review cost and positioning, retry the failed sitemap, then approve the independent development brief. Reload and return to Execution to resume.
5. Edit approved positioning and save it. The four-hour change allowance reopens cost. Sitemap and development versions survive. Review the replacement versions and inspect the forecast above the editor. Reject a draft with a reason, edit it and resubmit. The first two rounds are included in the client fee. Further rounds require a new fee decision. Each revision consumes internal effort.
6. Review copy, the assigned task list, build handoff, QA and schedule. Approve the Gmail draft and simulated client decision. Complete the manual checklist before launch approval. **History** exposes inputs, saved bodies, failures and simulation receipts. No message is sent. **Reset run** asks for a second click and clears only this project.

## Code map

- `apps/web/lib/types.ts`, `components/{Workspace,WorkspaceNav,UI,Overview,Studio,Detail,GuidedDemo}.tsx` and `WorkspaceNav.module.css` integrate navigation, domain matching and existing visuals.
- `apps/web/lib/{domains,portfolio}.ts` cover matching, source snapshots and workspace trends. `agency.ts` owns the graph, forecast, generation, change rules and local adapters. `agencyStore.ts` scopes browser persistence by runtime, tenant, actor and project, with version checks and browser locks.
- `apps/web/components/{Executive,ExecutiveField,AgencyRun,AgencyGuide}.tsx` and `Executive.module.css` implement the two views inside Workspace.
- `apps/api/monolith/{access,main,agency_model}.py` and `apps/api/tests/test_role_access.py` implement and exercise the optional drafting endpoint.
- `scripts/test-agency.mjs` and `scripts/test-agency-browser.mjs` exercise the new behaviour. `scripts/test-studio-browser.mjs` now asserts the current v9.6 replay and reference-source wording.

## Verify

```sh
node --test scripts/test-agency.mjs
npm run typecheck
npm run build
node scripts/test-agency-browser.mjs
npm run test:browser
(cd apps/api && uv run --frozen pytest -q)
```

Set `CHROMIUM_PATH` when Chromium is elsewhere. The agency suite uses the WebGL renderer by default and supports `MONOLITH_2D=1` for fallback checks. Set `MONOLITH_QA_OUTPUT` to capture screenshots outside the repository. Browser suites use the static export on loopback. Run them sequentially on small machines.

## Optional local suggestions

Standalone browser mode always uses the deterministic generator. In a connected workspace, the existing Agents SDK runtime can optionally use an operator-provided Responses-compatible model at `http://127.0.0.1:PORT/v1`. Set `OPENAI_BASE_URL` to that loopback endpoint, `OPENAI_MODEL` to the local model name and use only a local placeholder credential for `OPENAI_API_KEY`. The process must enable `MONOLITH_MODEL_CALLS_ENABLED=1` and `MONOLITH_AGENCY_LOCAL_MODEL=1`. Never point a real provider key at a local service. These are process-wide model settings. The default needs none of them.

A reviewer with `models:run` may request a draft alternative before approving positioning, creative, SEO or copy. No workspace records, edited text, agency receipts or previous drafts are sent by the control. The model has no tools and a one-call budget. A failure keeps the current draft. An alternative is an unapproved version with a trace. No live provider was used for verification.

See PROGRESS.md for outcomes and limitations. The next extension is capacity balancing across simultaneous projects. Keep external effects disabled in the demo.
