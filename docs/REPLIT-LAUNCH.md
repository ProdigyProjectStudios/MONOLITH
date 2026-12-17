# MONOLITH · private runtime handoff

## Manual path · no Agent

Use the verified feature SHA in the handoff, on `feature/executive-agency-v96`. Import the source and lockfiles into a private workspace. Do not import an old deployment, a local database, a preview, tokens, the validation ledger or generated HTML. Keep main untouched. **Hosting and publication require separate owner approval.** Stop before creating any billable resource until the worksheet below passes. No price is guaranteed.

1. Select the pilot or full profile below. Check service compatibility and a hard account spending limit before activation. Require a private HTTPS ingress with streaming. The current local demo remains available without hosted services.
2. Provide Linux, Node 24 and npm, uv with Python 3.12 or 3.13, and Chromium with its system libraries. Build from the repository root with `npm run replit -- build`. It installs locked web and Python dependencies, prepares the portable modules and compiles the production export. Preserve the API environment and the Node modules for runtime QA. Run the build in the target environment. Use a separate checkout for the showcase.
3. Set the private configuration below. Run `npm run replit -- preflight`. Require exit 0, configuration passed and inference false. This step reads settings and local files only. It intentionally reports services unchecked. A missing model key is expected. A failed command must be fixed before proceeding. Never paste secrets, service URLs or raw logs in chat.
4. After authorisation, back up the database and use `npm run replit -- start` as the single web process. For full only, start a separate persistent process from the same release with `npm run replit -- worker` after migration. Run `npm run replit -- check` in a separate terminal with the same settings. Keep ingress private pending acceptance. The command checks the installed migrations, vector extension and, for full, Redis and MONOLITH worker heartbeat. A heartbeat cannot prove job success.
5. Perform the acceptance checks below. Keep AI and connectors disabled. Stop for explicit release approval before publishing anything. If secrets, infrastructure or the price limit cannot be confirmed, keep the build offline.

## Optional Replit prompt

Only if the owner authorises its cost. Manual operation above needs no Agent.

> Use the imported verified feature revision unchanged. Read docs/REPLIT-LAUNCH.md. Report missing prerequisites by setting name only. With already approved resources run the provider-off preflight and check. Never edit code, provision services, show secrets, call a provider, sign into client systems or publish.

## Profiles and private configuration

| Profile | Services | Boundaries |
| --- | --- | --- |
| pilot | One continuously running private web process and dedicated persistent PostgreSQL with pgvector | Same authentication, tenant controls, agency review, evidence and deterministic Studio. Analysis can occupy the request. In-process work, monitoring and rate counters depend on this process. No independent queue, worker failover or horizontal scaling. A restart can interrupt a run. Inspect history before manually resuming. |
| full | Same web process and database, private durable Redis and one separately supervised RQ worker on queue monolith | Independent queued analysis and investigations, shared rate counters and worker readiness. Requires private networking and a verified worker lifecycle. Redis must allow RQ and Lua, avoid eviction and accept no untrusted writers. PostgreSQL remains authoritative. |

The runtime does not require Docker Compose. A static host, development port or sleeping shell cannot operate this service. If the platform cannot supervise both processes, choose the pilot with its stated limits or keep the full stack offline. Never substitute SQLite or use scripts/preview-team.py for launch. Persistent PostgreSQL is mandatory in both profiles. Test backups on a separate database.

Set values in the platform's private settings for each process. Avoid committing .env. Never place an account token or a service credential in NEXT_PUBLIC variables. Use separate environments and databases for rehearsal, validation and real work.

| Name | Setting |
| --- | --- |
| MONOLITH_ENV / MONOLITH_RUNTIME_PROFILE | production and either pilot or full |
| MONOLITH_SEED_DEMO / MONOLITH_TEAM_DEMO | Both 0. Start with an empty dedicated database. |
| WEB_ORIGINS | One exact lowercase HTTPS origin including any non-default port, with no path or trailing slash. Match the private hostname. |
| PORT | Injected web port, default 8080. The app listens on all interfaces behind the private gateway. A loopback origin binds only to loopback for tests. |
| TENANT_IDENTITIES | Private JSON in the shape below. Unique named actors and unique random tokens of at least 32 characters. Keep TENANT_TOKENS unset. Provide a named admin and at least one non-admin per tenant. Provision independently generated tokens privately, rotate by replacing the secret and restarting. |
| DATABASE_URL | postgresql+psycopg://USER:PASSWORD@HOST:PORT/DB?sslmode=verify-full with URL-encoded credentials. Configure a trusted CA using sslrootcert if required. Use a persistent endpoint and a dedicated role. For migration 002 the vector extension must be available and installed or installable. |
| REDIS_URL | Omit for pilot. For full use a dedicated private rediss://USER:PASSWORD@HOST:PORT/0 with trusted certificates. Use identical settings on the web and worker processes. Plain service connections are for isolated loopback tests only. |
| CHROMIUM_PATH | Executable for website QA. Default /usr/bin/chromium. Retain scripts/qa-agency.mjs and browser dependencies. Verify the binary runs with the target sandbox. |
| MONOLITH_MODEL_CALLS_ENABLED / MONOLITH_TEAM_AI / MONOLITH_AGENCY_LOCAL_MODEL | All 0. Leave workflows, model limits, credentials and rates absent for initial setup. Set OPENAI_AGENTS_DISABLE_TRACING=1. |
| Integrations | Omit MONOLITH_CONNECTOR_KEY, MONOLITH_OAUTH_ORIGIN, MONOLITH_GMAIL_*, MONOLITH_DRIVE_*, MONOLITH_ASANA_*, HubSpot credentials and telemetry exports. These profiles reject connector credentials. Reassess callbacks, encryption, scopes, dual control and budget independently before any connector rollout. |

Shape only. Replace each placeholder privately. Use a reviewer with the approver role and an analyst for actual collaboration. A viewer can only inspect. This is bearer authentication. The browser holds the entered credential in tab session storage. Require trusted devices, sign out and close the tab.

```json
{"tenant-id":{"owner":{"role":"admin","token":"REPLACE_OWNER"},"observer":{"role":"viewer","token":"REPLACE_VIEWER"}}}
```

## Service and recovery gates

- The build sets NEXT_PUBLIC_MONOLITH_RUNTIME=production. The ASGI gateway serves dist on / and the existing API on /api. It rejects other browser origins and never falls back to static HTML for API calls. TLS terminates upstream. Block direct access to the application port, bypass caching for API responses and preserve Authorization, Last-Event-ID, origin and streaming. Never log request bodies or query secrets. Allow long requests and disable buffering of text/event-stream. The server sends a heartbeat after 12 idle seconds.
- Startup takes a PostgreSQL advisory lock and applies the numbered files in apps/api/migrations once. Require the schema_migrations entries through 004 and the vector extension even with AI off. Before upgrades, drain work, stop writers, snapshot PostgreSQL with the provider or pg_dump -Fc and verify pg_restore --exit-on-error --no-owner into an empty separate database. Encrypt and restrict retained backups. Test a representative read, actor history and event counts. Check recovery objectives and audit retention before admitting real data.
- Expect GET /api/health to return ok and GET /api/health/ready to return ready. GET /api/workspace without credentials should return 401. The browser should prompt once for access. Verify a named viewer can reload and cannot read admin metrics. Open Discover → Data sources, sign out, then verify admin Runtime readiness shows In-process or Redis online with a current worker, model calls off. A configured credential alone proves no inference.
- On a disposable synthetic test workspace, exercise a deterministic investigation, observe ordered events from GET /api/investigations/{id}/events, reconnect with Last-Event-ID and check completion, saved history and absence of approval. Run a synthetic QA draft. Test the intended host through its real TLS ingress and restart services to verify persistence. Failure, missing extensions, queue lag, unsupported Chromium or an unbounded cost blocks release.
- Roll back by shutting ingress, pausing model dispatch, draining and stopping workers and stopping web. Preserve audit and allowance records. Pin the prior compatible release and verify against a restored database before switching. Isolate or discard outstanding synthetic queue jobs after review. Never replay external writes or rely on a restored ledger for remaining paid capacity. Reconcile with current provider records before enabling any calls.

## Cost worksheet · complete privately before provisioning

EUR 20 is the maximum **additional** total through first launch, including tax and exchange fees. It authorises no spend. Fill gross incremental euro amounts from the current account, including minimum commitments and overage limits. Missing, uncapped or unverified amounts block activation.

| Line | Initial maximum through launch | Minimum monthly with zero users |
| --- | --- | --- |
| Plan change, build, private access, hostname and TLS | Unknown | Unknown |
| Web process, network, storage, retained logs | Unknown | Unknown |
| PostgreSQL, vector support and backups | Unknown | Unknown |
| Redis plus continuous worker | Pilot €0, full unknown | Pilot €0, full unknown |
| Replit Agent | €0 manual path | €0 manual path |
| Inference | €0 while disabled | €0 while disabled, verify any account minimum separately |
| Other provider minimums, tax, FX and contingency | Unknown | Unknown |

Sum each column separately. Require the first total ≤ €20 **and** a separately approved enforceable platform cap. Price active monthly usage separately from the idle minimum. Add measured compute, traffic and database growth plus inference, calculated per workflow as attempted calls × (input bound × input price + output bound × output price) / 1,000,000 at the approved currency rate. Include tax, uncertain attempts and service minimums. No hosted minimum has been established here. An alert, an application ledger and a 20-call limit do not cap the hosting bill.

Cheapest verified fallback on an existing machine with dependencies is `npm ci && npm run build && python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` on a separate clean checkout with NEXT_PUBLIC_MONOLITH_RUNTIME and NEXT_PUBLIC_API_URL unset. This is the free browser showcase. It has no shared production service. For a disposable team rehearsal see HANDOVER.md.

## Provider readiness, activation and immediate stop

Read [the workflow and pricing matrix](AI-BOUNDARY.md). Keep all switches at zero and use preflight and authenticated /api/runtime/readiness to inspect credential presence, conflicts, queue status and inference configuration without a request to a model. Choose one of the existing explicit server credential or paired Replit settings. Verify the exact Responses endpoint, token accounting, storage policy and rates independently. Never paste a key into the UI.

The first possible paid test requires separate written authorisation, a disposable authenticated synthetic tenant, isolated database, named admin and non-admin, reviewed prior attempts across **all** environments and enforceable limits. Freeze all other validation environments first. Preserve the historical ledger. Unknown remaining usage means stop. The historical combined ceiling is 20 attempted calls, independent of euros. The only initial smoke scope is one draft and one expert answer. Limit the allowlist to draft,expert and cumulative attempts to verified prior plus two, at most 20. Never run a multi-turn investigation in this smoke test. No paid command ran here.

Production inference requires a separate acceptance decision, verified data permissions, quality evaluation, an approved priced allocation and explicit operator activation on all participating services. The launcher requires --allow-inference on start, worker and check in addition to the server gates. Preflight always stays provider-off. No unattended production allowance or reset is provided. The combined ceiling remains in force. A draft does not validate the other paths.

For an immediate shared stop, from apps/api with the correct private DATABASE_URL run `.venv/bin/python -m monolith.inference pause`. Turn the switches off, remove --allow-inference, revoke provider access if necessary and restart web and workers. Verify with `.venv/bin/python -m monolith.inference status`. Pausing prevents further dispatch and cannot cancel a submitted request. Preserve uncertain holds until accounted for. Never reset history.

## Evidence from the isolated rehearsal

A clean install and production build ran under Node 24 and Python 3.12. The ordinary build was checked separately. The first preflight correctly rejected a missing production export. The finished host passed provider-off preflight, service check, health and browser checks. These tests used loopback services, private temporary test certificates and synthetic identities. No live credentials were supplied.

| Verification | Pilot | Full |
| --- | --- | --- |
| PostgreSQL 17 with vector 0.8.0 | pg_restore of 1,706 synthetic Northstar events into a separate database | All four migrations, empty start, deliberate fixture import, pg_dump and restart |
| Dispatch | In process | Redis 8, one RQ worker and heartbeat |
| HTTPS / actual production export | Viewer login, paginated evidence, reload, admin role switch and viewer denial | Same checks plus direct Executive Intelligence entry |
| Deterministic Studio | 34 streamed events, successful cursor resume and completion | 34 streamed events, successful cursor resume and completion |

The full browser check recorded zero third-party requests and zero page errors. The PostgreSQL budget race used a third isolated fixture database, two tenants, synthetic prices and zero HTTP calls. One allocation succeeded and one was denied. The test database and sample numbers are unrelated to any real validation balance.

For a repeat **only on an isolated seeded loopback fixture**, set MONOLITH_STAGING_URL, MONOLITH_ADMIN_TOKEN_FILE, MONOLITH_VIEWER_TOKEN_FILE and MONOLITH_RUNTIME_PROFILE. Use the matching trusted test CA for Chromium and NODE_EXTRA_CA_CERTS. Run `node scripts/test-staging-entry.mjs`. For the deterministic write test use an HTTPS loopback IP, the certificate file in MONOLITH_STAGING_CA and MONOLITH_STAGING_SYNTHETIC=1, then `apps/api/.venv/bin/python scripts/test-replit-stream.py`. Keep both scripts away from real tenants.

Outstanding checks include Replit pricing, private ingress, platform TLS and buffering, remote database certificates and grants, backup retention, worker supervision, Chromium availability, restart and load limits, live provider quality and independent security review. Return any failed compatibility check to Codex. No interface work is assigned to Replit.
