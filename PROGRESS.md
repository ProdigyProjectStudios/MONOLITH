# Implementation progress

## Completed on feature/executive-agency-v96

- Verified the default branch and clean checkout at `8967b1246b12116f88422bcad9f74057eccf9f06`. The available Replit showcase and design branch tips were older than this sync. Preserved the original workspace, all nine destinations and Northstar.
- Added Executive intelligence and Agency operations via hash routing, search, top bar and mobile menu. Reused the field renderer, atlas, activity metrics, evidence drawer, simulations, motion, guided timing and blueprint sequence. Extracted the matching of request and response events so Northstar and the agency can specify different activities.
- Measured throughput by the last event per case, with split-window trends, cycle time, ranked findings and Studio completion receipts. Missing utilisation, financial and realised inputs remain explicit.
- Added fictional Alder & Vale Law, Fern House and Loom Works. Parsed labelled discovery transcripts, brand assets, owners, requested dates and approval pairs. The capacity and deadline model exposes the assumptions behind the baseline, proposed schedule and critical path.
- Implemented 15 versioned outputs from brief through launch. Added approval checks, rejection feedback, a three-attempt retry ceiling, independent generation batches, saved failures, change costing, scoped local receipts and a reversible rehearsal. A revision reopens dependent work and updates the cost gate.
- Inspected AgentOps at `bf07ab4` (orchestration/engine.ts and execution-evidence.ts) and Integrations OS at `96f9a11` (core/graph.mjs and engine.mjs). Adapted approval and run records, explicit simulation labels, ready batches, settled results, idempotency and retry patterns. No application or service dependency copied.

## Boundaries and outstanding work

- Browser-local, synthetic agency operations only. No cross-device persistence, shared review queue, identity verification for fictional signatories, external mail, project creation, publishing, live billing or DSP data. Reset erases the selected project's browser ledger. It leaves other projects and Northstar intact.
- Drafting uses deterministic templates and structured discovery fields. The existing opt-in model path in Studio is specific to refund evidence. It is preserved. A separate, optional one-turn local model suggestion can replace a positioning, creative, SEO or copy draft. The control requires a loopback provider, server opt-in and model permission. It reads the bundled fictional intake only. Runner tests use a mock. Free-form file extraction is outside the current fixture path.
- The forecast assumes weekdays, no holidays, and starts from a fixed fictional kickoff. Each project is scheduled independently. Week-one owner totals expose conflicts but do not automatically move work between projects. These are scenario dates and direct labour estimates. Actual delivery, realised savings and statistical deadline probabilities need outcome data.
- QA checks page-name coverage and presents manual checks. It does not build, browse or deploy a client website. The walkthrough never grants approval. After opening it, pause to perform reviews at your own pace.

## Verification

- Node 24, npm ci, npm run typecheck and npm run build passed. The exported application is tested on loopback. No deployment, external messages or provider requests.
- All nine groups in `node --test scripts/test-agency.mjs` passed. Coverage includes day boundaries, overlapping review windows, rate and failure sensitivity, owner and staff limits, source matching, approvals, stale versions, failed QA, bounded retries, replay after JSON reload, isolated keys and optional drafting failure.
- Chromium WebGL checks passed at 1440, 390, 1024 and 320 CSS pixels. The full workflow checks at 1440 and 390 exercised a full sandbox release, positioning change, retained sitemap, timeout and retry, rejection, reload, review, checklist, project switch and reset. The other widths covered the path through brief generation. Browser tests blocked non-loopback traffic. The WebGL run used the export before the final optional model controls and priority-list spacing adjustment. A second run with MONOLITH_2D=1 on the final export passed all four widths and repeated both complete workflows.
- Original Studio browser suite passed desktop and mobile in compatibility rendering mode, including the guide, scenario, investigation, architecture, Observatory, replay, approval, blueprint download, reload and twin. An initial run timed out on the software renderer. The v9.6 sync had also changed visible labels. Updated stale assertions to match Core Engine replay and Reference wording. The new WebGL suite separately checked real node selection on both new maps and route rendering in the atlas.
- All 206 tests in the final API suite passed, including denial for non-model roles and hosted providers. The optional local model path was exercised with a mocked Runner only.
