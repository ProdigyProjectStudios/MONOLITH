# Implementation progress

## Demo tenant isolation, auth hardening & Replit pilot prep after 407cd61

- **Security isolation:** Reserved `demo:` tenant namespace and `demo-visitor` actor in `settings.py`; isolated `POST /api/auth/demo` and all `MONOLITH_LOAD_DEFAULT_SOURCE=1` seeding (`store.py`, `team_seed.py`) strictly to `demo:showcase`; hardened `verify_session()` to require `SESSION_SECRET` in production and reject forged showcase cookies on private tenants; added `POST /api/auth/demo/reset` (strictly scoped to `demo:showcase`) and per-IP login brute-force rate limiting (`429` after 10 failures / 5 min) in `main.py`; mapped `demo:showcase` to friendly workspace labels in `Workspace.tsx`.
- **Tests:** `tsc --noEmit` and `NEXT_PUBLIC_MONOLITH_RUNTIME=production npm run build` passed. Full API suite passed **308/308** tests (including `tests/test_showcase_isolation.py` and `tests/test_role_access.py`). Node unit suite passed **39/40** checks (`scripts/test-graph-history.mjs` skipped because `apps/api/.venv/bin/python` is not created under Replit's shared `.pythonlibs`).
- **Visual & runtime checks:** Verified running preview in Chromium at 1440×900, 768×1024, and 390×844, plus live `demo:showcase` API boundary check (5 Northstar sources, 328 cases, 4 showcase projects: Alder & Cove Architecture, Birch & Reed Law, Eastmere Arts, Moss & Field; `/api/report` cached ~78 ms).
- **Open items:** `dashboard-polish.patch` (`f6e161b`) was not present in `attached_assets/` and remains unapplied. Paid AI remains disabled (`MONOLITH_MODEL_CALLS_ENABLED=0`). Stopped before billable provisioning or publishing pending owner approval of Replit cost estimates.

## Private runtime rehearsal and final verification after b5e63ed

- Frozen npm and uv installs, portable refresh, TypeScript, ordinary build and a clean provider-off production build passed. The final API run passed 305 tests, including launch checks. The seven Node test files passed 34 checks. The focused 21-test decision evaluation overlaps the API total.
- Chromium passed the six Operations screens at 320, 390, 768, 1024, 1280 and 1440 px, the separate Opportunities selection and comparison tests, offline discovery, session expiry, named-team review and sandbox, guest expert and revocation, creative briefs and studios, and Executive decisions. Agency passed in 2D and Chromium software WebGL at 320, 390, 1024 and 1440 px. Original Studio passed desktop and phone in 2D. Rehearsals used separate disposable servers for team roles and proposals. Extra creative tests were rerun after seeding their three synthetic projects.
- A clean production export served with the existing API passed both in-process and Redis/RQ profiles. Local PostgreSQL 17, pgvector, four migrations, restart, backup and separate restore, Caddy test TLS, role switching and zero third-party requests, SSE completion and cursor resume, named Executive entry and PostgreSQL reservation contention passed. Local native packages replaced the failed space-constrained Docker rehearsal. Full Docker, real Replit, hardware GPU, independent security, paid model quality and real savings remain unverified.
- See docs/REPLIT-LAUNCH.md for precise prerequisites, failed gates, prices still needing account evidence, operator steps and rollback. No live validation or deployment. No changes to the selector.

## Evidence, pilot checks and specialist constraints after a4e84c9

npm ci, portable refresh, TypeScript, build, 34 Node tests, the API rerun (291 before removing five manifest-only checks and adding one real visual check), and the revised 21-test evaluation passed. Six-width Operations and Opportunities, offline worker, gateway expiry, named roles, guest expert, 2D Agency and original Studio, seeded Executive and intercepted mobile creative tests passed. The first run exposed obsolete shared-identity fixtures, a literal newline in test data and a disk limit during Docker setup. Tests now use named admins for live-mode permission checks, keep legacy denial and use fresh loopback ports. No model or external actions.

## Shared inference controls after 5f9767a

84 targeted API tests passed with synthetic provider responses. Shared SQL allowance, workflow switches, uncertain holds, pause and redacted status implemented. Requires verified global prior usage and operator rates before later authorised tests. Platform spend controls remain external.

## Opportunities · independent stacks after d13309e

Clean install, typecheck, build, six-dashboard browser regression, offline discovery and the new scripts/test-opportunities.mjs passed. Rebuilt and repeated the focused checks after tightening phone headroom. Covered keyboard and touch, long names, filters, empty results, overlap, deep link, reload and browser Back. Captures in docs/operations-intelligence.

## Six operations dashboards after 2133f88

The [operations walkthrough](docs/operations-intelligence/README.md) includes the refreshed desktop and phone captures. The branch now has separate views for diagnosing frequent or slow work, ranking and comparing transitions, reading original records, modelling costs, inspecting a proposed design and recording its review. Dashboard work runs through `476938e`. No agency or backend contracts changed.

- Pulse compares elapsed time with occurrence share. Opportunities shows eight selectable peaks per page and the selected share. The effort matrix and case overlap remain available.
- Evidence maps a time range to a contiguous slice of the existing longest-first trace. The last page is bounded to that interval. Pin an observation to compare across pages. A case search clears the duration filter.
- Economics supports monthly inspection and a five-year break-even control. It tests whole adoption percentages against the existing cash forecast. It reports when even full adoption falls short. Estimates remain separate by intervention.
- Solution exposes a four-layer architecture and proposed exception handling. Decisions separates the working proposal from recorded approvals, surfaces the rationale at each stage and compares reported effort with the projection for a matched volume.

### Verification for this pass

- Clean dependency install, TypeScript, production build, 263 API tests and 34 Node checks passed. The new calculation check covers the first qualifying adoption rate, no costs and unattainable break-even.
- The connected browser suite passed at 320, 390, 768, 1024, 1280 and 1440 px. It exercised the flow, rankings, filters, overlap, interval boundaries, case pinning, monthly sensitivity, design exceptions, approval, both exports, pilot reporting and register recovery against a disposable fictional database.
- The offline worker and history suite and the local gateway reload and expiry suite passed. A Chromium check over the preview host’s network address reached all six screens and the mobile menu. The automated accessibility scan reported no WCAG 2 A/AA or 2.1 A/AA violations in the six main content areas. This was a targeted check.
- Team permissions, guest authentication, revocation, expert guidance and re-review passed in a separate disposable instance. A mobile Chromium smoke check rendered Executive Intelligence with software WebGL2 and opened the Solution exception view.
- The existing agency regression passed at 1440, 390, 1024 and 320 px with its 2D renderer. A separate touch-enabled Chromium run with motion enabled followed an opportunity into Evidence, selected month 30 on the cash chart, rehearsed a missed review and opened the approval requirements. No submission was made in the owner preview.
- The original Intelligence Studio browser regression passed in 2D at desktop and mobile widths. It covered the six-stage investigation, guided walkthrough, architecture explorer, case study, Observatory, replay, approval, export, reload and digital twin.

Owner review, physical-device testing, representative operator trials, live provider and OAuth verification, independent financial validation and production infrastructure remain open. No paid calls, deployment, external delivery or merge to main.

## Investigation depth and financial review after 861c0e8

The [operations walkthrough and fresh captures](docs/operations-intelligence/README.md) show the current feature branch. Commit `5ee3668` added the case trace, prior period comparison, shared cohorts and aggregate-only specialist advice. The integrated workspace now has selectable ranked stacks, a matrix, search, department and signal filters, paged case inspection and neighbouring source events. The first 100 links receive detailed data immediately. Later links are inspectable on demand.

Economics retains separate estimates for each intervention. The server recomputes the selected scenario and saved alternatives. The review tracker shows the latest version, engineering JSON and readable brief exports, matched pilot observations and independent spend review. A second named reviewer must supply a ledger reference. Entered amounts are not independently verified. No paid labour is inferred from elapsed time.

Verification on this pass:

- 263 API tests passed, including mock-provider privacy and evidence checks, prior windows, ties, long registers, shared cohorts, reconciliation permissions and negative financial outcomes. All 33 Node checks passed. TypeScript, the production build and the offline worker passed.
- Chromium exercised all six stages at 1440, 1280, 1024, 768, 390 and 320 px on a fresh isolated database. After correcting a selector for the metric button, the full journey passed ranking, filters, comparison, case search, paging, independent estimates, approval, both exports and pilot history across reload and window changes. The single-actor demo does not perform second-person finance review. This boundary was exercised in API tests.
- The separate team and expert browser suites passed, including guest restrictions and revocation. A desktop axe smoke check found no violations in the six main content areas under its WCAG 2 A/AA and 2.1 A/AA rules. Chromium reached the preview server over its network address and exercised mobile navigation. The hosted gateway still requires the owner's session.

Outstanding review includes the owner's visual assessment against the agency workspace, real operator testing, physical devices, representative benchmarks, independently reconciled savings, live model quality, OAuth and production infrastructure. No external delivery, paid model call, deployment or main merge was performed.


## Operations intelligence after 3774bcc

The general operations workflow is available in Discover → Operations intelligence. See the [walkthrough, scope and six synthetic captures](docs/operations-intelligence/README.md). Portable discovery and decision controls shipped in `63a83d8`. The workspace, flow visualisation, economics, architecture and review interaction followed in `a07736a`. The next changes grouped overlapping chart points, added the decision register and expanded the engineering packet. Existing Northstar, agency and guest routes remain available.

The portable workflow discovers direct transitions in current records and four independent practice streams. It keeps elapsed intervals separate from active effort and cash. Editable adoption scenarios, staged solution alternatives and the engineering export use one transition at a time. Named roles and server-side version checks protect proposals, human reviews and pilot reporting. No decisions were seeded in the owner preview. The new browser test uses a separate database.

Verification includes two passing runs of 258 API tests, 33 Node checks, TypeScript, production build and the offline worker. Chromium exercised Pulse, Opportunities, Evidence, Economics, Solution and Decisions at 1440, 1280, 1024, 768, 390 and 320 px. The connected test checked practice isolation, a custom software proposal, approval, JSON export, reported pilot outcome, reload and opening the saved assumptions from another analysis window. The gateway session simulation, team, expert, temporary guest, executive and creative studio suites passed. An initial operations Back assertion timed out. A separate history trace verified both navigation targets and the remaining handoff checks.

Final checks after `dc47d09` included an unchanged passing rerun of the operations suite and desktop and mobile Studio journeys through investigation, replay, human approval, blueprint, reload and twin. Agency passed at 1440, 390, 1024 and 320 px in 2D and WebGL. The WebGL wrapper reached its time limit after the first two widths. The same test body passed for the remaining two in a separate run. The server network address loaded all six new views and the mobile menu. Axe found no WCAG 2 A/AA or 2.1 A/AA violations in the six main content areas in the desktop run. This was an automated smoke check.

An additional API test uploaded a fictional conservation log into an independent tenant, checked both paths, the revisit, source rows, elapsed time and department boundaries, then confirmed that a rejection blocks export. All five tests in test_solutions.py passed after this addition. The 258-test full-suite count above predates this last test.

The observed sample is bounded and labels only flag potential review or manual work. Proposed software interfaces require discovery with a system owner. No provider, OAuth or deployment was exercised. The private gateway requires the owner's session. No savings were verified and no real implementation was launched.


## Owner review and handoff verification after 280f8bf

The WebGL test caught overlapping labels when the tablet handoff map reopened. Collapsed maps now discard their label positions until the visible dimensions match the projection. Desktop, tablet and phone checks passed in WebGL and 2D. The four-role repeat verified the Content simulation, recovery, feedback, QA repair and signed ZIP. Bringing the proof tab forward fixed the blank capture and avoided a stalled wait inside the sandbox. Updated the nine-scene tour with product captures, pause and resume, timed narration and a local MP4 encoder.

Across the pass, 254 API tests, 31 Node checks, TypeScript, production build, original Studio, agency, field, planning, operations, expert, guest, role, session, mock provider, studio, executive and offline tour suites passed. Chromium ran at widths down to 320 px. The final export loaded Executive and five team destinations from the preview server on its network address. No approval was seeded. The owner-only gateway requires a signed-in browser. The hosted owner session, physical devices, live providers, production infrastructure and actual commercial savings remain unverified. No deployment, live accounts or paid AI calls.

## Studio economics and fresh demo after 80b952b

Three hand-written, unapproved Birch & Reed studies now seed through the normal alternatives endpoint. A single control compares the latest saved option per style. Increased moodboard text contrast and previewed exact edits in the page layout before changing the draft. The Executive simulator now shows each studio’s own department, hourly rate, project margin and baseline difference. The closed ledger uses logged hours and the reconciled comparison when available. The Willow exercise never displays the host project’s commercial inputs.

Production build, typecheck and the expanded studio suite passed. Checked brand, copy and website layouts at 1440, 1024, 768, 390 and 320 px. Verified read-only revision modelling at 1440, 768 and 320 px, the two-hour Design baseline and the third extra hour. A test initially found both the comparison and the proof. It now checks the proof paragraph directly. The live server’s network address loaded Executive, Portfolio, Positioning, Brand, Copy and Website in a fresh browser without HTTP errors. Anonymous requests to the private Cloud gateway require owner sign-in. No access to the owner’s signed-in session.

## Expert decisions and departmental handoffs after c67298d

Approved corrections now show the reviewer, originating feedback version, links to current departmental versions and an unchanged-text warning. Invalidation removes stale links. Retirement removes the active trace. The workspace summary compares two equally sized groups of three to five dated first decisions for the same specialist. It skips re-reviews, does not share other projects’ text and makes no claim that guidance caused an improvement.

254 API tests and 31 Node checks passed. TypeScript, production build, four-role handoffs, the signed ZIP, Executive forecasts at five widths, 2D delivery review and gateway session recovery passed. The browser test checked the warning before changing and approving Page copy and continuing through website QA, repair and release. A screenshot taken before the website frame had painted is excluded from delivery. Recheck captures after allowing the embedded frame to render.

## Studio comparison and editorial work after 906794e

Rebuilt the verified checkpoint using npm ci and frozen API dependencies. Its 252 API tests and 29 Node checks passed. Added comparison of current and saved directions on website, stationery and moodboard proofs. New editor checks cover repeated sentences, exact replacement offsets, change previews, undo, voice comparisons and keyboard selection. The first signed-package run caught loss of a typed headline on a new direction. Preserving that headline until the direction gets its own edit fixed the regression. The four-role test passed including cross-project return, stale edits, QA repair and ZIP integrity. The updated logic suite passed 31 checks. Mocked three-option generation covers cancellation, selected passage, returned options and explicit application. No provider, external delivery, paid services or deployment.

## Earlier · creative pass 6c48522 after da6b353

Continue from latest feature/executive-agency-v96 tip, verify 6c48522 ancestry. Preserve v9.6, approval gates and existing work. Feature branch only. No main merge, paid calls, live accounts or deployments. Read AGENTS.md, HANDOVER.md, PROGRESS.md, ROADMAP.md and docs/agency-usability/BRIEF.md. Earlier notes below are historical.

Built Brand moodboards, typography through ZIP, HTML guidelines, positioning comparison, shared library (30 active alternatives per stage/page), Copy site review, voice comparison and sentence tools, one-call three-option AI exploration for administrators with saved drafts, Expert review signals and correction proposals, Executive review map. Demo stays deterministic. Willow practice is isolated. Provider output tested with mocks only.

252 API and 29 Node tests passed. Production build and Chromium studio and signed ZIP journeys passed before final VoiceLens and sentence chart tweaks. Final typecheck passed. Browser exit codes before these tweaks (0 means passed):
- creative-studios 0
- team-journeys 0
- executive-decisions 0
- creative-brief 0

NEXT rebuild with npm ci, uv sync --frozen in apps/api, npm run typecheck and npm run build. Start fresh seeded private preview per instructions below. Test positioning comparison, voice lens and sentence chart. Run scripts/test-{creative-studios,creative-brief,executive-decisions,team-journeys,delivery-review}.mjs sequentially, plus existing guest, batch and Studio regressions. Add mocked browser coverage for three-option generation and selected passage, inspect responsive visuals and refresh owner-tour captures. Keep provider setup and production validation separate. No real savings established.

## Owner review and integrated verification after 370f9c4

The [90-second owner tour](docs/agency-usability/delivery/README.md#90-second-owner-tour) uses nine real product captures from separate fictional fixtures. It runs independently of the app and makes no service calls. The Chromium harness loads the exact generated HTML in memory because this environment blocks direct file navigation. All nine scenes, keyboard navigation, enlargement and closing passed at 1440, 1024, 768, 390 and 320 px. Timed progression, restart and image decoding passed. A silent 1920 × 1080 H.264 presentation was encoded locally and checked for 90 seconds and 2,160 frames. Rebuild the HTML and the optional video from source. Generated media stays outside the product export.

The final build passed the directed draft browser mock, specialist journey through the signed ZIP, QA remediation, four roles, cross-project handoffs and scoped return. The independent batch release passed at 1440, 768 and 390. Guest authentication, revocation, expert guidance, re-review and propagation passed. So did the 2D and software WebGL delivery checks down to 320 px, the separate fictional agency workflow in 2D, and the local session gateway including reload and expiry. Direct HTTP checks confirmed the service on port 3000. Access through the hosted owner's session remains unverified.

The original Studio timed out twice on the first walkthrough when run concurrently with other jobs. A sequential compatibility pass using Chromium with GPU and WebGL disabled passed desktop and mobile, including the guided investigation, replay, approvals, blueprint export and reload. The isolated rerun with default Chromium graphics also passed the full desktop and mobile suite, including the fresh walkthrough. The original timeout limits and application behaviour were preserved. Run browser regressions sequentially on small machines.

## Brand, Copy and specialist direction after eeb3cb5

Each concept now keeps separate ink, background and accent settings. Check the contrast ratio, adjust ink to the 4.5 threshold, reset the palette or download JSON. Only an applied specification enters the draft. Load the reviewed brand into Creative direction to carry custom colours to the approved website. Photography remains a study. Copy and SEO offer up to three in-memory variants per page and a reversible literal replacement preview. Leaving the studio or saving a version clears the options. Undo is available while the replaced text is unchanged.

With the operator switch enabled, an administrator can confirm one directed draft for a ready or retryable Brand, Creative, SEO or Copy stage. The server stores its brief on the returned version. Wording and word-count checks persist through manual edits and guidance review. Tone and creative freedom are instructions for the model. The checks do not certify tone or factual accuracy. Existing human decisions remain mandatory.

TypeScript, production build, 247 API tests and 27 Node checks passed. The mock provider recorded one call and the server blocked approval until an edited version passed. The mobile UI check intercepted writes and covered demo visibility, conflicts, cancellation and a single-stage request. Chromium caught incorrect background and accent picker values. After correction the studio suite passed at 1440, 1024, 768, 390 and 320 px, including palette export, variant restoration, replacement, undo and the isolated website proof. The disposable role journey verified the custom colours in the downloaded preview ZIP. No paid calls, live accounts or deployments.

## Shared planning and commercial reporting after d732f4a

Schedule now exposes exact active booking slots and the scheduler’s UTC business-day origin. The read-only scenario endpoint accepts a versioned pool index and daily hours alongside review days. Results include affected project forecasts. Changed projects, capacity revisions and rolling date windows invalidate comparisons. The saved schedule and admin form remain separate. The project ledger adds a delivery-cost diagram, department selection, margin ordering and local CSV exports. Open forecasts and reconciled work remain distinct. Exports contain project names and financial figures, so treat them as internal.

TypeScript, production build, 246 API and 25 Node checks passed. Read-only Chromium checks passed at 1440, 1024, 768, 390 and 320 px on synthetic records, covering date paging, trial/reset, department selection, a three-project CSV and switching projects back into Schedule. The API tests compare a simulation to a subsequently saved disposable plan and cover invalid capacity, stale revisions and tenant isolation. No live integrations, deployment, verified productivity claims or paid calls.

## Execution and departmental handoffs · ad2b734 after 1b5c552

- Executive opens the project selected in the active lens, including the default first result. My Work preserves the task, filters and original project through stage changes, reload, browser Back and the explicit return. Browser history stores only navigation identifiers. No drafts, source excerpts or credentials are saved there.
- The Overview topology and Execution list share the direct inputs and next steps, including release dependencies between projects. Select a map node to inspect the corresponding direction. Follow a row to open the specialist work. The view identifies final blockers separately from other outstanding approvals. Selecting a review version moves focus to the work without saving or approving it. Compact studio headers retain their proofs and offer the same map.
- TypeScript, the production export, 239 API tests and 21 Node checks passed. Executive and Operations passed in Chromium at 1440, 1024, 768, 390 and 320 px. The small portfolio shows all three seeded projects. The read-only creative studio checks passed. Delivery passed in both software WebGL and 2D, including label separation on phones. The same-origin session test loaded all eleven routes and exercised reload and expiry. The isolated release test reached ZIP download at 1440, 768 and 390. Its first pass hit the production rate limit on the third fixture. Spacing the test cases resolved this without changing the service.
- The four-role browser journey passed, including unsaved edits, stale device handling, approved inputs, copy revision, QA repair, ZIP integrity, invalid links, a cross-project launch dependency and the return to its original scoped task. Guest authentication, expert guidance, re-review, propagation and revocation also passed. Team field checks passed in 2D. The original Studio walkthrough passed on desktop and mobile in compatibility mode. The fictional agency regression passed at 1440, 1024, 390 and 320 px in 2D. The separate WebGL runs for team fields and the fictional agency were not repeated in this pass.
- Verified Executive, Portfolio, Positioning, Brand, Copy and Website in Chromium against the fresh preview by loopback and direct machine address. The environment proxy returned 503 for the internal address. A direct connection succeeded. The private HTTPS gateway requires its owner session. An anonymous request returned 401. The signed-in owner session remains unverified. Demo and test databases are separate. No live credentials, paid models, external messages or deployment.
- [Walkthrough and captures](docs/agency-usability/delivery/README.md#from-a-blocked-deliverable-to-a-decision). Next focus is Schedule, capacity and commercial reporting. Real-world time savings, production integration and physical-device validation remain open.

## Agency Operations · Portfolio and My Work after f206120

The portfolio compares release buffers, projected costs against baseline, forecast profit and review queues. Open a project’s review count to see outstanding inputs and direct dependants in My Work. Specialty, project scope and queue survive reload and browser Back. The spotlight uses existing role-aware action labels. No API or provider changes.

TypeScript, production build and 19 Node checks passed. The seeded read-only operations test passed at 1440, 1024, 768, 390 and 320 px including sorting, project filtering, handoff navigation and Back. The isolated four-role test passed including QA recovery and signed ZIP. The follow-up CSS removes the scroll limit for up to three projects. Rerun node scripts/test-operations.mjs on a seeded preview to confirm mobile layout before the next Execution pass. No deployment, real accounts or paid AI calls.

## Executive Intelligence · Project outlook after cd1ef79

[Walkthrough and screenshots](docs/agency-usability/delivery/README.md). Four selectable views bring forward the most urgent deadline, largest cost overrun, biggest forecast reduction in active hours or lowest forecast profit. Each view opens the relevant project. The existing approval trial, stage explorer, review queue and commercial ledger remain available.

The forecast uses supplied team inputs only. Missing fees or incomplete baselines reduce coverage. The extra-hours slider tests a single department at a fixed fee and marks the first whole hour with negative profit within its 0–40 h range. The project list and portfolio totals stay at their original values. No time entry, schedule, approval, model call or ledger write occurs. Branding, Copy and Website production are unchanged.

Verification used synthetic records. TypeScript, the production build, 239 API tests and 17 Node checks passed. The seeded Executive test covers all four views, mobile project selection, the loss threshold and clearing the trial at 1440, 1024, 768, 390 and 320 px. The first phone capture exposed a slider alignment offset. After a scoped CSS fix, the marker test passed at every width. The 2D and WebGL delivery reviews passed through 320 px. The isolated four-role journey passed through QA recovery, viewer restrictions and signed ZIP checks. The batch release test passed at 1440, 768 and 390 px. No deployment, live accounts, paid provider validation or production data.

## Website proofs · b8b0535

Brand direction can be loaded explicitly into the creative draft. New website packages render the approved identity, optional homepage headline and signed per-page inputs as offline HTML with original SVG artwork. Website production shows the stored documents in a sandbox with full, tablet and phone widths. The sample on a blocked demo build is a separate Willow Advisory exercise. See [the walkthrough](docs/agency-usability/delivery/README.md). Previously signed packages remain unchanged.

Production build, typecheck, 239 API tests, 13 Node checks and Ruff passed. The five site tests also passed after moving the renderer entry point. The API compared the returned proof with every ZIP entry and rejected stale revisions and a different tenant. All three practice directions passed the offline QA runner. Browser verification caught duplicate React keys when switching stages or resizing. The two sections now have distinct keys. The seeded studio check passed from 1440 to 320 px. The isolated four-role run saved and approved a Modern identity, loaded it into Creative direction, verified the resulting headline and copy in the saved build, caught duplicate metadata, repaired QA and checked the signed release ZIP.

This pass used synthetic records only. No live model, real integrations, deployment, full WebGL or fresh guest session reruns. This is a reviewable website package with inert forms and local assets. Photography rights, hosting and live enquiry handling still need separate signoff.

## Visual checkpoint c82f436

Start with the copyable prompt in HANDOVER.md. GitHub has the full-width brand, copy and search studios, eight new walkthrough captures, and separate schedule and financial indicators for Executive, the shared portfolio and the fictional agency simulation. No API, model, OAuth, release package or main branch changes.

Production build, TypeScript, 235 API tests and 13 Node checks passed. The seeded compatibility-renderer delivery review passed through 320 px. The final creative studio regression passed brand and writing layouts at 1440, 1024, 768, 390 and 320 px, plus stationery, comparison, claim selection, phone proof and reset. The test rejects external requests and writes to the team API. The four-role test initially expected the previous combined loss label. Its updated assertion checks the loss amount and negative margin together. The rerun passed through identity studies, copy restoration, QA recovery, role boundaries and signed ZIP. The 2D agency simulation also passed at 1440, 390, 1024 and 320 px.

This pass does not certify WebGL, external integration, production infrastructure, guest and session reruns or measured productivity. The visual concepts use local reference photographs and preset marks. The copy checks are deterministic. Next visual review should compare the proofs against the generated site, check the review experience on phones and test the complete owner walkthrough. Real model work needs separate authorisation.

## Specialist design and commercial comparisons

Executive decisions now name affected work. The approval trial reports the selected project's change in calendar days and remaining deadline buffer. Commercial value separates project hours and delivery costs from individual department changes. The creative workspace adds identity studies and contrast checks, versioned art direction text, per-page SEO and copy editing, desktop and phone layouts, approved search and brand references, claim cues, comparison and single-page restore. The dependency map remains available on demand.

Production build, TypeScript and 13 Node checks passed. The first 2D browser review and four-role journey passed, including modifying creative direction, undoing edits, isolated copy changes, rejected drafts, QA repair and signed release ZIP. A separate narrow review checked the brand board at 320 px. No backend, deployment or provider changes. This pass does not certify external accounts, WebGL or measured savings. The prior screenshots show the old sidebar.

## Agency navigation

The project and active view controls now sit together beneath WorkspaceNav on desktop and phone. The delivery review checks arrow navigation, End, Escape and focus return. The first run exposed delayed focus on route changes. TeamWorkspace now sets focus at layout time. The large server-demo warning has been removed. Server enforcement is unchanged. The production build, typecheck and four-role journey through QA recovery and signed ZIP passed. The preview session regression passed before the focus timing fix. The delivery review now chooses Reviews explicitly because a demo actor may have personal assignments.

## Wrap-up · application code 89e1106

Production build, TypeScript, 235 API tests and 13 Node checks passed. The latest export passed delivery review with WebGL and 2D, 2D team fields and agency rehearsal, four-role release with QA recovery, expert and guest flows, session recovery across eleven routes, and the Studio desktop and mobile regression in compatibility mode. The initial Studio run was interrupted during an export change and rerun on the final export. The new instrumented handoff review reached 320 px with distinct labels. [Synthetic captures](docs/agency-usability/delivery/README.md).

At wrap-up, the additional three-width team release batch and the broader WebGL agency and field repeat runs on this export were unconfirmed. They passed on the preceding export. The server and API responded on port 3000. The preview gateway requires the owner's login and returned 401 to an unsigned request. No signed-in external test, paid provider, real OAuth connection, deployment or production certification.

## Handoff labels and workload inspection

Fixed a 320 px label collision, sizing of rehearsal outputs and collapsed comparison bars found by visual review. Additional assertions check these in the browser. The new build, typecheck, 13 Node checks and 2D delivery review passed. The earlier export passed the WebGL and 2D team and agency suites, four-role journey, guest and expert, session recovery on all 11 routes, and three-width release checks. Rerunning on the updated export. The previous Studio run was stopped after the export changed.

## Shared visual language and scheduling

Reused Overview's feed and header styling, navigation elements, focus trails and live topology in the two requested areas. Executive stage exploration opens the underlying work. A read-only approval comparison reuses the scheduler and checks both capacity and project revisions. Department effort now links to its deliverables. The rehearsal includes linked dependencies and searchable output history. Typecheck, build, 235 API tests, five-width team fields and the new delivery review check passed in 2D. The first review test left its own unsaved fictional intake open. The test now verifies and accepts that specific discard prompt before continuing. WebGL and remaining workflow checks are still running.

## Delivery records and finance

The updated build and four-role journey passed through editing, lost-update protection, QA recovery and release. Fixed duplicate feedback labelling and distinguished the intake preview from the created project's heading. Guest and authentication regressions passed. The three-width batch passed on the commercial checkpoint. Further art direction and combined checks remain.

## Specialist workflow

Rebuilt and visually checked the transferred c02c23c branch on a fresh three-project demo. Added responsive stage navigation, draft comparison, visible quality and human review controls, expert discussion with citations, memory status and downstream links. The production build passed. Chromium exercised isolated guest access, saved conversations, propagation, approval blocking, corrections and revocation. Screen captures checked desktop, tablet and phone dimensions. All 234 API tests and 13 Node checks passed on the unchanged backend and logic. Full post-redesign verification remains open.

## Executive and Agency redesign · account transfer

From Replit commit `3cd575f`, the decision view, stage graphic, navigation and grouped queues are implemented. Build, typecheck, 13 Node checks and the five-width 2D team fields run passed before the mobile spacing and scroll anchor fixes. The Schedule and Portfolio checkpoint adds a dated task timeline, workload bars and labelled stage navigation. Typecheck passed again on these changes. All 234 API tests passed on the unchanged backend. The final UI still needs a rebuild, visual review and browser regressions. The first-pass previews are not current. No live AI, external delivery, deployment or main merge. See HANDOVER.md for scope and resumption instructions.

## Expert Intelligence and guest demonstrations

Implementation `4df0e10` follows usability checkpoint `a8a5c90` on `feature/executive-agency-v96`. The branch retains the v9.6 workspace and prior agency work from `bf28dac` and `ed5bcaa`. Main stays separate.

- The [operator guide and code map](docs/agency-usability/EXPERT.md) cover the twelve specialist steps. Each discussion is scoped to the current tenant, project and step. Local answers quote ranked evidence, explain blockers or report saved quality results. The configured model route accepts only references from the selected evidence set and checks the project revision and thread again before saving.
- Reviewers approve, decline or retire proposed methods, preferences, corrections and standards. Project memory can inform downstream steps. A change reopens affected work and preserves earlier versions and decisions. Automatic text rules and manual reviewer criteria are enforced at sign-off. Existing versions keep their historical contents. Save a new version to run new checks.
- Named administrators issue single-use codes for 24 hours from creation. Guests have separate fictional workspaces and tab credentials. The server checks expiry and revocation on every protected request. Guest sign-out ends access. A retention sweep removes ended guest records. The private preview host has its own access policy.
- [Replit](docs/agency-usability/REPLIT.md) handles provider wiring and visual refinement only. See [the audit and captures](docs/agency-usability/README.md) for role walkthroughs and a guest session from redemption through revocation.

### Acceptance evidence

- The production export, TypeScript, Ruff on touched Python files, all 225 API tests and all 13 Node tests passed. Mocked provider tests covered invalid citations, stale replies and a valid response.
- Browser checks passed for a one-time invitation, team-only navigation, a saved discussion across reload, blocked approval, corrected draft, downstream evidence, manual confirmation and revocation. Guest screenshots use fictional data. A second redemption was denied.
- The batch release test passed at 1440, 768 and 390 px with the normal production limiter. An earlier concurrent run shared a test account with the invitation suite and hit HTTP 429. Repeating the checks sequentially resolved it. The four-role workflow covered a 1366 px administrator, tablet analyst, mobile approver, 320 px viewer, concurrent edits, actual offline QA failure and recovery, and a signed ZIP matching the preview.
- WebGL team controls, keyboard exploration and the 2D team alternative passed at 1440, 1024, 768, 390 and 320 px. The fictional agency rehearsal passed with WebGL and 2D at 1440, 1024, 390 and 320 px. Northstar Studio passed desktop and mobile with WebGL disabled. The cookie-gated browser regression passed the eleven routes, team reload, archive and expiry recovery.
- The temporary demo serves the updated export and fictional projects. Chromium opened the Birch & Reed Law discovery brief directly and verified both Discussion and Expert memory on the running demo server. Signed-out requests to both the HTTPS root and team API returned 401. The previous checkpoint recorded successful workspace, team, records and report requests during the owner session. Browser checks of this build used local Chromium and the cookie gate. The shared browser controller could not start, so an independent signed-in inspection through the external gateway remains unverified.
- No live model call, real provider connection, external delivery, production deployment or human usability study was performed. The guest lifecycle uses an accelerated clock for expiry testing. Run a monitored pilot on the intended HTTPS host before distributing invitations to customers.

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
