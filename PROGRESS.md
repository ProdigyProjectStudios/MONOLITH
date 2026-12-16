# Implementation progress

## Agency usability · paused for handoff

- Inspected the running f9686c4 interface through eight role scenarios. See [the audit](docs/agency-usability/README.md). These are browser task walkthroughs, without real-user testing.
- Added decision-first project ranking, labelled economics, links to individual project views, My Work filters, eight specialist contexts, assignment and single-step generation, progress and blocker links, a readable field selector, expanded visualisation mode and guided chapters. Changes are saved for further testing.
- Added API coverage for role and revision checks, targeted execution and capacity delay. Initial TypeScript failure in the tab handler was edited. Typecheck, build, full API suite, browser acceptance, screenshots and authenticated external checks still need confirmation. Do not use prior passing results as evidence for this checkpoint. See [HANDOVER.md](HANDOVER.md) for restart instructions.

## Private preview session fix

- Reproduced the reported cross-workspace 401 using an HttpOnly cookie gate. The original HTML request carried the session cookie. The first workspace data request omitted it. Every route waited on the same failed bootstrap.
- Same-origin workspace requests now retain the host session. Browser cookies remain excluded from separate API origins. Hosted replay requests preserve the gateway session without receiving a workspace bearer. An HTML gateway 401 now has a session-specific message, and the inactive browser-mode switch is hidden in hosted mode.
- The production build, TypeScript, all nine agency groups and the archive reader test passed. The new Chromium gateway regression passed all 11 routes at 765 × 780, replay catalog access, the separate team view, reloads and expiry recovery. The named-user desktop and mobile workflow also passed through release and reload. The hosted gateway requires the owner's session, so browser verification used a local authenticated proxy over the running preview.

## Shared workspace extension from ab00b4b

- Extended the same Executive intelligence and Agency operations destinations with team mode. Preserved the original browser portfolio, walkthrough, Northstar and other routes. Rechecked the AgentOps run engine and Integrations OS graph before implementing server-side approval, claim, batch and retry semantics.
- Reused the role middleware, named credentials, tenant lock, record store and audit log. Added version checks, cross-device update notices, source history, traceable reviews, stale-result rejection and manual lease recovery.
- Added real project intake with original downloads, bounded text excerpts and targeted regeneration. Added deterministic drafts and an optional bounded model provider. Produced linked static website pages, ZIP downloads and automated offline browser reports tied to the saved build digest. Human sign-off remains mandatory.
- Added an editable cross-project staffing pool, prerequisite releases, weekday forecasts, paid time and comparison evidence. Executive reporting shows hours by department, labour and total cost comparisons, approval waits and project profit. Baselines and rates lock after time is recorded. Reconciled results require a closed ledger and comparison evidence for savings. No waiting time enters paid effort.
- Added OAuth, scoped metadata reads, encrypted credential storage, refresh, connection history, explicit two-person delivery and provider receipts for Gmail, Drive and Asana. No real accounts connected, messages sent, paid inference, DSP access or deployment.

### Verification on the extension

- All 217 API tests passed with uv run --frozen pytest -q. New checks cover role and tenant isolation, stale revisions, source changes during execution, lease recovery, selective regeneration, cost and hours calculations, scheduling, document extraction, QA gates, model boundaries and mocked OAuth, token refresh, sync retry and one-shot delivery. Ruff checks passed for the new Python modules, tests and preview helpers.

- TypeScript, the Next production build and all nine pilot test groups passed. The original agency browser suite passed at 1440, 390, 1024 and 320 px using the compatibility renderer. The original Studio suite results below are from the pilot.
- The authenticated browser test passed a desktop intake, budget update, all approvals, real local Chromium QA, release ZIP and executive summary. A second mobile analyst session reopened the release, checked all eight team tabs, reloaded and returned to the original rehearsal. No page overflow was detected at 1440 and 390 px.
- The temporary demo served on the non-loopback interface. Chromium verified the Executive intelligence heading, Northstar metrics, team commercial summary, WebGL executive field and WebGL team field. The seeded example contains only fictional forecasts. A deliberately broken local page produced actionable link, label, metadata, accessibility and overflow failures.
- Compose configuration with the optional team overlay validated. The optional container image has not been built. The authenticated and demo previews used the repository's Python environment, Node and local Chromium.

### Outstanding production validation

- Register each OAuth app, enable scoped consent, verify provider behaviour and revoke test grants. Provider responses and model calls have only been simulated. Manual sync is bounded metadata, with no background mailbox ingestion or webhook engine. Verify ambiguous dispatches at the provider.
- Test the target hosting stack, PostgreSQL concurrency, restart and restore procedures, storage encryption, key rotation, upload screening, retention and monitoring under load. Named bearer identities are operator-managed. Collaboration uses polling. Large portfolios will need pagination and a separate worker for unattended execution.
- Validate the site's public network performance, real forms, content and accessibility manually. Automated checks operate only on generated static sites. No domain, live form or hosting is configured. Validate profitability against real, approved time and accounting records. The planning pool assumes generalist staff.

## Original fictional pilot

### Completed on feature/executive-agency-v96

- Verified the default branch and clean checkout at `8967b1246b12116f88422bcad9f74057eccf9f06`. The available Replit showcase and design branch tips were older than this sync. Preserved the original workspace, all nine destinations and Northstar.
- Added Executive intelligence and Agency operations via hash routing, search, top bar and mobile menu. Reused the field renderer, atlas, activity metrics, evidence drawer, simulations, motion, guided timing and blueprint sequence. Extracted the matching of request and response events so Northstar and the agency can specify different activities.
- Measured throughput by the last event per case, with split-window trends, cycle time, ranked findings and Studio completion receipts. Missing utilisation, financial and realised inputs remain explicit.
- Added fictional Alder & Vale Law, Fern House and Loom Works. Parsed labelled discovery transcripts, brand assets, owners, requested dates and approval pairs. The capacity and deadline model exposes the assumptions behind the baseline, proposed schedule and critical path.
- Implemented 15 versioned outputs from brief through launch. Added approval checks, rejection feedback, a three-attempt retry ceiling, independent generation batches, saved failures, change costing, scoped local receipts and a reversible rehearsal. A revision reopens dependent work and updates the cost gate.
- Inspected AgentOps at `bf07ab4` (orchestration/engine.ts and execution-evidence.ts) and Integrations OS at `96f9a11` (core/graph.mjs and engine.mjs). Adapted approval and run records, explicit simulation labels, ready batches, settled results, idempotency and retry patterns. No application or service dependency copied.

### Original pilot boundaries

- Browser-local, synthetic agency operations only. No cross-device persistence, shared review queue, identity verification for fictional signatories, external mail, project creation, publishing, live billing or DSP data. Reset erases the selected project's browser ledger. It leaves other projects and Northstar intact.
- Drafting uses deterministic templates and structured discovery fields. The existing opt-in model path in Studio is specific to refund evidence. It is preserved. A separate, optional one-turn local model suggestion can replace a positioning, creative, SEO or copy draft. The control requires a loopback provider, server opt-in and model permission. It reads the bundled fictional intake only. Runner tests use a mock. Free-form file extraction is outside the current fixture path.
- The forecast assumes weekdays, no holidays, and starts from a fixed fictional kickoff. Each project is scheduled independently. Week-one owner totals expose conflicts but do not automatically move work between projects. These are scenario dates and direct labour estimates. Actual delivery, realised savings and statistical deadline probabilities need outcome data.
- QA checks page-name coverage and presents manual checks. It does not build, browse or deploy a client website. The walkthrough never grants approval. After opening it, pause to perform reviews at your own pace.

### Pilot verification

- Node 24, npm ci, npm run typecheck and npm run build passed. The exported application is tested on loopback. No deployment, external messages or provider requests.
- All nine groups in `node --test scripts/test-agency.mjs` passed. Coverage includes day boundaries, overlapping review windows, rate and failure sensitivity, owner and staff limits, source matching, approvals, stale versions, failed QA, bounded retries, replay after JSON reload, isolated keys and optional drafting failure.
- Chromium WebGL checks passed at 1440, 390, 1024 and 320 CSS pixels. The full workflow checks at 1440 and 390 exercised a full sandbox release, positioning change, retained sitemap, timeout and retry, rejection, reload, review, checklist, project switch and reset. The other widths covered the path through brief generation. Browser tests blocked non-loopback traffic. The WebGL run used the export before the final optional model controls and priority-list spacing adjustment. A second run with MONOLITH_2D=1 on the final export passed all four widths and repeated both complete workflows.
- Original Studio browser suite passed desktop and mobile in compatibility rendering mode, including the guide, scenario, investigation, architecture, Observatory, replay, approval, blueprint download, reload and twin. An initial run timed out on the software renderer. The v9.6 sync had also changed visible labels. Updated stale assertions to match Core Engine replay and Reference wording. The new WebGL suite separately checked real node selection on both new maps and route rendering in the atlas.
- All 206 tests in the final API suite passed, including denial for non-model roles and hosted providers. The optional local model path was exercised with a mocked Runner only.
