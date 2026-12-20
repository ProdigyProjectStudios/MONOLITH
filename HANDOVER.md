# MONOLITH · operations intelligence

## Current handoff · isolated showcase demo & Replit pilot prep after 407cd61

Stay on `feature/executive-agency-v96`. Main is untouched. No paid AI calls, external integrations, or permanent deployment changes were triggered during this pass.

- **Critical security fix (demo tenant isolation):** `POST /api/auth/demo` now binds exclusively to the reserved `demo:showcase` tenant (`Principal("demo:showcase", "demo-visitor", "showcase")`). `settings.py` reserves the `demo:` tenant namespace and `demo-visitor` actor ID alongside `guest:`. `verify_session()` rejects any `demo-visitor`/`showcase` cookie targeting a private tenant and requires `SESSION_SECRET` in production. `MONOLITH_LOAD_DEFAULT_SOURCE=1` seeds Northstar and the four fictional showcase projects (**Alder & Cove Architecture**, **Birch & Reed Law**, **Eastmere Arts**, **Moss & Field**) into `demo:showcase` only — private tenants in `TENANT_IDENTITIES` stay completely clean. Added `POST /api/auth/demo/reset` (scoped strictly to `demo:showcase`) and per-IP brute-force rate limiting (10 failed attempts per 5 minutes -> `429`) on `POST /api/auth/login`.
- **Verification:** `tsc --noEmit`, `NEXT_PUBLIC_MONOLITH_RUNTIME=production npm run build`, `308/308` backend API tests (including 3 new isolation/rate-limit tests in `apps/api/tests/test_showcase_isolation.py`), `39/40` Node unit tests (`test-graph-history.mjs` expects a local `apps/api/.venv/bin/python` symlink), and desktop/tablet/mobile Chromium visual checks (1440, 768, 390 px) passed.
- **Pending patch:** `dashboard-polish.patch` (Codex checkpoint `f6e161b`) was not attached in `attached_assets/` during this pass; attach it to apply and reconcile cleanly on top of this commit.
- **Deployment gate:** Stopped before publishing pending owner approval of the Replit Autoscale + PostgreSQL cost breakdown against the EUR 20/month ceiling.

## Earlier handoff · provider-off release candidate after b5e63ed

Use the remote feature tip containing this entry. Original baseline d13309e → 5f9767a independent Opportunity stacks → a4e84c9 shared inference allowance → b5e63ed evidence and specialist checks → private host packaging. The model selector is deferred. Main is untouched.

Start with [REPLIT-LAUNCH](docs/REPLIT-LAUNCH.md) and [AI-BOUNDARY](docs/AI-BOUNDARY.md). No paid tests, deployment, live accounts or external client actions were performed. Hosting is blocked until the owner can verify all incremental charges through first launch within EUR 20, including taxes and FX, plus enforceable limits and separate approval. The historical combined 20-call ceiling is independent. Never reset or infer the balance.

Both profiles passed local PostgreSQL, TLS gateway, authenticated browser and deterministic stream checks. Use the manual commands in the runbook. Preflight is provider-off. The normal static build remains a showcase. Do not use a demo server or local database for launch.

Next operator step is cost and service eligibility. Next Codex work is to address any target-host compatibility findings, test operational limits, independently validate provider behaviour and assess factual accuracy and voice with authorised evidence. Release, connector access and any inference activation require separate approval. No dashboard engineering is assigned to Replit. Ignore earlier activation directions where they conflict with this entry.

## Evidence, pilot checks and specialist constraints after a4e84c9

Open Solution to compare a matched control and a downside case. Proposed checks travel with new approved JSON and text exports. Use Test approval windows → Explain on a shared project. See docs/AI-BOUNDARY.md for evaluation v1. Next finish the provider-off Replit packaging and isolated PostgreSQL, Redis and worker rehearsal.

## Shared inference controls after 5f9767a

See docs/AI-BOUNDARY.md for configuration and limits. Model selection stays unchanged. Next extend evidence-backed interventions, creative and expert checks, then Replit launch preflight. No live calls.

## Opportunities · independent stacks after d13309e

Verified d13309e at origin. Restored Relief selectively from 2133f88 inside the current investigation desk. Use ?stage=Opportunities#operations-intelligence. Continue with the shared inference boundary, decision intelligence and no-Agent launch verification. Leave model selection unchanged. No paid calls, real data or deployment.

## Earlier · review the general operations dashboards

Use the verified tip of `feature/executive-agency-v96` on ProdigyProjectStudios/MONOLITH. Preserve all existing changes including the agency work through `3774bcc`, the general operations release through `861c0e8`, the provider and trace support in `5ee3668` and all following changes. Read AGENTS.md, PROGRESS.md, ROADMAP.md, docs/agency-usability/BRIEF.md and [the operations guide](docs/operations-intelligence/README.md) before editing. Work only on this feature branch. No merge to main, deployment, video production, paid model calls or live accounts.

### Current operations dashboards

The individual screen commits after `2133f88` are Opportunities `974957f`, Pulse `eabcb46`, Evidence `a4e7b9b`, Economics `80fced4`, Solution `b6ddb4c` and Decisions `476938e`. Use the latest feature head including the verification record. The specialist agency screens remain separate. The [operations guide](docs/operations-intelligence/README.md) includes actual phone and desktop captures. Owner feedback on the visual direction is still pending.

Start at `?stage=Opportunities#operations-intelligence` with the fictional Northstar workspace and a 30-day window. These are useful acceptance checks for another session.

- In Opportunities select a peak, switch ranking metrics, compare shared cases and try the effort matrix. The first 100 links carry full inspection data. Later links have summary entries with on-demand detail.
- In Pulse change the selected origin, compare elapsed share with frequency and trace a destination. The marked link is the current selection. The percentage includes transitions outside the diagram.
- In Evidence select the refund link’s 12–24 hour group, inspect its 26 occurrences and pin one for comparison. Go to the final page. Exactly two records belong there. Search all case IDs to clear the interval filter. The optional aggregate model review still requires an explicitly enabled named administrator. Use mocked transport in development.
- In Economics move the chart cursor with arrow keys. Test the five-year adoption threshold and model a different build cost for Integration. Switching back restores the original inputs. The chart cursor changes the view only. Testing a threshold changes the active scenario. Unsubmitted edits are in memory.
- In Solution step through the design, switch to Exception and inspect Human review. The diagram describes a proposed intervention. It performs no external actions.
- In Decisions expand each stage to inspect the requirement or recorded rationale. Keep the editable draft separate from the saved version. Only use a fresh disposable instance for test submissions. Check saved assumptions, alternative costs, controls and version before approval. Export both formats and record a matched pilot. A different actor with approval permission must check actual spend. Never seed a decision or count waiting time as paid effort.

The page lives in `apps/web/components/Operations.tsx`. See `InvestigationDesk.tsx`, `OpportunityTerrain.tsx`, `SolutionStudio.tsx`, `CashProjection.tsx`, `Architecture.tsx`, `DecisionTrail.tsx` and their CSS modules. Economic calculations use `apps/web/lib/solutions.ts`. Preserve the API and worker contracts in `apps/api/monolith/{discovery,solutions}.py`. Run `scripts/test-solution-browser.mjs` and `scripts/test-discovery-offline.mjs` after rebuilding. See the [verification notes](PROGRESS.md) and [isolated setup](docs/operations-intelligence/README.md). Never use the owner preview for test writes.

## Earlier · process discovery and solution design

Continue only on `feature/executive-agency-v96` from its latest verified GitHub tip. Preserve the agency work through `3774bcc`, portable discovery and governance in `63a83d8`, the integrated flow in `a07736a`, the decision register in `dc47d09` and subsequent verification changes. See PROGRESS.md for the completed reruns. Read AGENTS.md, PROGRESS.md, ROADMAP.md, docs/agency-usability/BRIEF.md and [the new workflow guide](docs/operations-intelligence/README.md). No main merge, live accounts, paid model calls or deployment.

Start the owner review at `#operations-intelligence` via Discover. The prior executive and specialist URLs still work. For a general business walkthrough, open the fictional Northstar approval interval and trace a source pair. Edit adoption and cashable share, compare rules with a custom case service and inspect the human gate. Switch to freight or manufacturing to demonstrate discovery without commerce-specific labels. Practice examples cannot write proposals. For a connected review use the current workspace in an isolated demo. Use the existing fresh preview instructions below, separate from the disposable automated test on port 9017. Do not copy a preview URL, credentials or generated database into Git.

Code starts in `apps/api/monolith/discovery.py` and `solutions.py`, `apps/web/components/Operations.tsx` and `SolutionStudio.tsx`. The cross-window decision register is independent of the legacy recommendation and approval APIs. Approval is bound to an exact proposal and evidence fingerprint. Store versions in tenant-scoped solution records. The implementation packet documents recommendations and acceptance criteria. No real systems are changed. Current limitations and priorities are in ROADMAP.md.

## Earlier agency handover


## Creative studios, expert decisions and owner review

Continue on `feature/executive-agency-v96`. Verify the remote tip and preserve newer work. The previous account checkpoint `906794e` is an ancestor. Read AGENTS.md, PROGRESS.md, ROADMAP.md and docs/agency-usability/BRIEF.md. Keep the v9.6 workspaces, approval gates, tenant boundaries and existing data contracts. No merge to main, deployment, paid calls or live accounts during this work.

Start a fresh isolated demo using the commands under [Shared workspace and temporary preview](#shared-workspace-and-temporary-preview) below. Use the current owner-only cloud URL. The open browser must be signed into the owning account. The hosted gateway and MONOLITH workspace authentication are independent. Never copy a session or keep the URL in Git.

- Start at `#executive-intelligence`. Ask why a project below its cost baseline is ten days late. Follow the discovery brief to its handoff map, then try changing the approval window.
- Open `?agency=team&view=Execution&step=brand#agency-operations` and choose Birch & Reed Law. Try Compare directions → Latest saved per style → Moodboard. Inspect the cost of a revision. The three stored options are hand-written demonstrations. No seed grants approval.
- In Page copy, choose About and Review all pages. Select the first sentence, close the review and try “We can talk through your choices.” in Refine selection. Apply and undo. This Willow exercise is independent of the selected project. The signed project and guidance demonstration uses disposable identities in scripts/test-team-journeys.mjs.
- See the [walkthrough and export commands](docs/agency-usability/delivery/README.md) for the offline presentation, timed narration, and optional FFmpeg video. Rebuild from the checked-in WebP captures. The interactive app remains separate.

Next validate with agency staff on physical touch devices and assistive technology. Prioritise observed time to choose a creative direction, review a flagged claim and find the cost of an extra revision. A controlled pilot needs credible baselines and reconciled work logs. Live model quality, OAuth accounts and deployed infrastructure require separate authorised validation. Earlier checkpoints below are historical.

## Earlier · creative review and revision costs after 80b952b

Use the latest feature/executive-agency-v96 and the fresh demo instructions below. In Execution → Birch & Reed Law → Brand system choose Compare directions → Latest saved per style → Moodboard. The library contains three hand-written concepts and no approvals. Cost of a revision reuses the Executive simulator with Design selected. Three extra active hours take the scenario one hour over the department baseline. Reset and switch to Page copy → About. Select a sentence in Review all pages and enter replacement text. The proposed edit appears in the proof before applying it. Willow practice is isolated and has no cost or save controls.

Pending verification at this checkpoint includes tablet WebGL handoff labels after a collapse, the refreshed tour and repeat signed-site capture. Use separate MONOLITH_QA_OUTPUT directories since several suites reuse filenames. Keep all credentials, preview links and scratch databases out of Git. Older entries are historical.

## Earlier · review evidence after c67298d

Stay on feature/executive-agency-v96. Read the latest PROGRESS.md, AGENTS.md, ROADMAP.md and docs/agency-usability/BRIEF.md. Keep all existing v9.6 work. The owner demo uses fictional Birch & Reed Law, Eastmere Arts and Moss & Field. Never seed approvals or put preview links in Git. Run signed-package and correction tests on disposable databases.

The Expert correction trace is in Expert guidance → Review signals. In the four-role test, reject Page copy v1 with a note, propose a shared correction, have a reviewer approve the guidance and examine the unchanged warning on v2. Save corrected wording for v3, then review the saved version. The website, QA, communication and launch steps keep their own gates. For a transfer before the next checkpoint, finish the fresh seeded library, proof contrast and passage preview checks, refresh the offline owner captures and record the full browser results. Older notes below are historical.

## Earlier · creative studios after 906794e

Verify the tip of `feature/executive-agency-v96` and preserve newer work. The studio pass extends the existing proof renderer into a multi-format comparison. Each edited direction can keep its own headline. A fresh direction auditions the current headline. Select a saved option above any comparison column to inspect its artwork, voice, positioning and contrast. In Page copy, select a sentence bar or highlight wording. Preview the replacement in context and undo it. Voice & evidence compares the page or site with a local sample. Provider tests intercept all team writes and simulate responses. Never connect real accounts or enable a paid provider for these checks.

Next, complete the Expert correction trace, owner tour captures and final regressions. Use the private preview commands below with a new isolated demo. Birch & Reed Law has the brand draft in the fresh fixture. Keep practice copy and concept photography separate from real project approvals and signed packages. See PROGRESS.md for results. Older notes below are historical.

## Earlier · creative pass 6c48522 after da6b353

Continue from latest feature/executive-agency-v96 tip, verify 6c48522 ancestry. Preserve v9.6, approval gates and existing work. Feature branch only. No main merge, paid calls, live accounts or deployments. Read AGENTS.md, HANDOVER.md, PROGRESS.md, ROADMAP.md and docs/agency-usability/BRIEF.md. Earlier notes below are historical.

Built Brand moodboards, typography through ZIP, HTML guidelines, positioning comparison, shared library (30 active alternatives per stage/page), Copy site review, voice comparison and sentence tools, one-call three-option AI exploration for administrators with saved drafts, Expert review signals and correction proposals, Executive review map. Demo stays deterministic. Willow practice is isolated. Provider output tested with mocks only.

252 API and 29 Node tests passed. Production build and Chromium studio and signed ZIP journeys passed before final VoiceLens and sentence chart tweaks. Final typecheck passed. Browser exit codes before these tweaks (0 means passed):
- creative-studios 0
- team-journeys 0
- executive-decisions 0
- creative-brief 0

NEXT rebuild with npm ci, uv sync --frozen in apps/api, npm run typecheck and npm run build. Start fresh seeded private preview per instructions below. Test positioning comparison, voice lens and sentence chart. Run scripts/test-{creative-studios,creative-brief,executive-decisions,team-journeys,delivery-review}.mjs sequentially, plus existing guest, batch and Studio regressions. Add mocked browser coverage for three-option generation and selected passage, inspect responsive visuals and refresh owner-tour captures. Keep provider setup and production validation separate. No real savings established.

## Start here · owner review after 370f9c4

Continue ProdigyProjectStudios/MONOLITH from the latest feature/executive-agency-v96 tip. Verify 370f9c4 is an ancestor. Preserve v9.6, existing work, role checks and all approval gates. Push only to this feature branch. No merge, force push, deployment, paid AI calls or live accounts. Read AGENTS.md, PROGRESS.md, ROADMAP.md, docs/agency-usability/BRIEF.md and the delivery walkthrough. Use the private preview instructions below with a disposable team database. Restart the API along with the updated production export.

Open `?agency=team&view=Schedule#agency-operations` for the shared capacity calendar and `?agency=team&view=Commercial%20value#agency-operations` for project economics. Use `node scripts/test-planning-browser.mjs` on a fresh seeded demo. Tests and caveats are recorded in PROGRESS.md. The [studio walkthrough](docs/agency-usability/delivery/README.md#creative-studios) covers palette editing, contrast correction, variant selection and replacement. Use Eastmere for an editable Brand review and the Willow practice copy. Leave the owner demo unchanged. Website layout studies, temporary editorial options and concept exports are separate from approved versions and the website package.

Run browser suites one at a time on two-core machines. The original Studio passed with default graphics in isolation after parallel runs timed out. For a new session, run the checks below plus `node --test scripts/test-planning.mjs scripts/test-studio-tools.mjs`, `node scripts/test-creative-studios.mjs` and `node scripts/test-creative-brief.mjs`. The latter intercepts team writes and simulates model availability. The API tests use a mock. Only an administrator in a separately configured workspace can confirm a directed model draft. No live model output, production readiness or real savings have been validated.

For a quick owner review, build the [nine-scene offline tour](docs/agency-usability/delivery/README.md#90-second-owner-tour) with `node scripts/build-owner-tour.mjs /tmp/MONOLITH-tour.html`. Run `node scripts/test-owner-tour.mjs` to check navigation, playback, enlargement and responsive layout without a server. For live interaction use a fresh demo fixture. For deeper creative work, consider reviewed variant history across sessions and editorial comparisons linked to the active brief. Preserve existing approval gates and project boundaries. Replit can handle provider setup and visual refinement separately. The sections below are historical notes where they overlap with this update.

## Earlier · Execution and departmental handoffs at ad2b734

The feature commit follows 1b5c552. Its final production export passed both the WebGL and 2D delivery checks down to 320 px, the four-role journey including cross-project return, and the original Studio and fictional agency regressions. See [the full verification record](PROGRESS.md).

Continue from the remote tip of `feature/executive-agency-v96`. Verify ancestry and preserve newer work. Push only to that branch. No merge, force push, deployment, paid AI or live client accounts. Read AGENTS.md, PROGRESS.md, ROADMAP.md, docs/agency-usability/BRIEF.md and the [current walkthrough](docs/agency-usability/delivery/README.md). Keep the Overview renderer, v9.6 typography, compact navigation, existing studios and all review, QA and permission gates. Conserve usage.

Seed a new disposable private preview with the commands below. Owner links and SQLite files are temporary. Use `#executive-intelligence`, `?agency=team&view=Portfolio#agency-operations` and `?agency=team&view=Execution&step=position#agency-operations`. Substitute `brand`, `copy` or `build` for the studio links. Keep the demo unapproved. The Willow exercise and sample proof are separate from a real saved project.

The selected Executive project now carries into Portfolio. In Birch’s Reviews queue, follow Positioning, compare Inputs with Next steps, then open Discovery brief. Its approval alone cannot unlock positioning. Select the amber version to read the work. My Work returns to the originating task and filters even after following other handoffs or reloading. The return context belongs to browser history. Direct links remain self-contained. Switching projects in the header clears the return context. Only available projects and current queue members can be restored. See PROGRESS.md for verification limits.

**Completed in subsequent passes** · Schedule, shared capacity, commercial reporting and specialist studio controls. Preserve the existing Executive decision views, other nine screens and departmental handoffs. Keep waiting separate from labour and forecasts separate from measured outcomes. Live integrations, model setup and production validation remain separate.

### Agency Operations · Portfolio and My Work

Start at `?agency=team&view=Portfolio#agency-operations`. The top comparison is in the shared Team workspace. The separate fictional simulation is unchanged. Choose the review count for Birch to open its queue. Use All projects to widen the scope. Selecting a project in the header now keeps My Work open. Queue links use workScope=project alongside the project ID. The spotlight shows missing prerequisites or direct consumers. It never approves or saves anything. See PROGRESS.md for verification and remaining checks.

### Executive decision views

Use [the four-step walkthrough](docs/agency-usability/delivery/README.md) on the seeded server. The public static showcase has no shared team data. Project outlook uses open team forecasts. The deadline list still allows inspection of authorised projects. The commercial views exclude delivered projects, keep cost overruns separate from reductions, and exclude incomplete hour baselines. The selected view and project use the current history entry. Changing view or project discards the extra-hours trial. There are no new API calls, writes or provider settings. See PROGRESS.md for verification scope.

### Earlier checkpoint · website proofs

Continue on feature/executive-agency-v96. [Visual walkthrough and captures](docs/agency-usability/delivery/README.md). Refresh the private preview after rebuilding. In the shared team demo choose Execution, Birch & Reed Law, then Brand system or Page copy. The separate Agency portfolio opens the browser simulation.

StudioProof and CreativeStudio render local concepts and an editable page proof. Stock images and font licensing are recorded in [SOURCES.md](apps/web/public/studies/SOURCES.md). Studio photographs and mock stationery are illustrative. In Creative direction, use Load approved brand, then Use direction in draft. Review, save and approve that creative version to carry the selected mark, palette, display style and optional homepage headline into a new build. The build uses system typefaces and inline vector art so the ZIP stays self-contained. Unstructured creative text falls back to the first hex colour and editorial styling. Use direction in draft is a local edit. Review edits takes you to the version form. Local phrase and sentence checks flag possible issues for a human reviewer. No model or connector is required.

Website production shows the stored build in a sandboxed frame with page and width controls. The site endpoint returns JSON with preview=true after the same revision, tenant and SHA checks as the ZIP. Existing packages remain byte-for-byte unchanged. The iframe disables navigation and submissions. Use its external page strip. In the seeded team demo, open the blocked Website production stage for a separate, read-only Willow Advisory sample. It uses the real renderer and three fixed designs. It does not publish or approve any project. No archived package is regenerated on read.

The Willow copy exercise appears only to the demo role with blocked, never-drafted copy. It has no project data, save callback or approvals. For a real draft, follow the approval path. Run `node scripts/test-creative-studios.mjs` on a fresh seeded demo and `node scripts/test-team-journeys.mjs` against its own disposable identities. Optional MONOLITH_QA_OUTPUT saves synthetic captures. See PROGRESS.md for verification scope.

## Earlier checkpoint · creative studios and project economics

Continue from the remote head of feature/executive-agency-v96. The work follows the navigation checkpoint ba8fce4 and the prior account's df76cb2. The owner wants substantial improvements in each workflow and is conserving usage. Keep the compact Team views menu, project switcher, current review gates and the other v9.6 screens intact. No merge to main, deployment, paid AI calls or real accounts.

**Where to look.** Use the seeded team server below. The bare Agency route is a separate fictional rehearsal. Choose Team workspace or use `?agency=team&view=Execution&step=brand#agency-operations`. See [the updated walkthrough](docs/agency-usability/delivery/README.md). Local demo dates change with seeding. Leave any existing user demo data alone.

- TeamPriorities and ApprovalTrial explain which dependent steps a review affects and how a selected project's date changes. CommercialLedger compares active hours and total delivery cost separately with the supplied baselines. Only complete comparisons show a project hours delta. Actual reductions still need reconciliation and a reference.
- CreativeStudio provides three art directions, adjustable primary ink, headline previews, a white-on-ink contrast readout and a page editor for copy and SEO. These are local design aids. Direction choices enter the existing draft only on request. The approved creative direction's first hex colour is used by the existing build. Typography, the illustrative motif and the preview layout are studies. They do not automatically become website assets.
- Each copy page uses the existing one-line contract with per-page comparison and restore, compatible with the original editor. Voice and metadata use specialistContext for approved inputs. Phrase alerts are lexical suggestions, never factual verification. Review, version, approval and QA constraints remain server-owned.
- Remaining work includes richer project-derived creative concepts and collateral, evidence-backed alternatives and rewrites, richer brand and claim evaluation, and measured real-world productivity validation. Model-backed work requires a separately authorised test workspace. Full visual signoff, real integrations and deployment are separate. See PROGRESS.md for verification limits.

## Team workspace navigation after df76cb2

The agency sidebar and persistent temporary-server message have been removed at the owner's request. Open the current view button under the global header to switch views. The adjacent selector changes the active project. Access remains role-filtered. The compact Demo identity is informational. Guest expiry and demo restrictions remain in force. See TeamMenu.tsx, TeamMenu.module.css, TeamWorkspace.tsx and scripts/team-menu.mjs. The captures in docs/agency-usability/delivery predate this change.

Work in focused increments on feature/executive-agency-v96. Keep Executive's layered project view and existing agency panels. The requested direction also includes evidence-led executive briefings, clearer commercial comparisons and specialist experiences for branding and copywriting. Distinguish an interactive concept preview from a saved or approved deliverable. Use only synthetic records and local drafts for validation. No deployment, live model calls or changes to main.

## Saved handoff · application code 89e1106

Start from the latest remote tip of feature/executive-agency-v96. [Director walkthrough and seven running-app captures](docs/agency-usability/delivery/README.md). Executive and Agency changes are in place. The stakeholder asked to wrap up and conserve usage. No merge or deployment. Follow the demo and validation commands below. A new machine needs its own disposable demo and preview URL. The old temporary URL requires its owner's ChatGPT session.

The final export passed the new delivery review in both renderers, including phone label checks, and the role, guest, Studio and session workflows. If resuming, confirm the remaining repeat runs with node scripts/test-team-browser.mjs against the named test server, node scripts/test-agency-browser.mjs and node scripts/test-team-fields.mjs with WebGL. All three passed before the last layout changes. Do not infer production readiness or measured savings from the synthetic walkthrough.

## Responsive delivery checkpoint after 9fb55c2

Continue only from the latest feature/executive-agency-v96 tip. The code and build include active layer inspection, a sticky project switcher, per-person bookings, date focus, an opt-in Overview composition for small fields, separate phone targets and restored rehearsal timelines. The Overview markup and other screens retain their existing behavior. See the verification commands below, including the new sizing and label collision regressions. The preview uses a temporary owner-authenticated gateway. An unsigned HTTP request returns 401. Never send account tokens or credentials.

Final browser reruns are in progress. If interrupted, start with scripts/test-delivery-review.mjs, both field and agency checks, and the Studio regression. No paid AI, deployment, live accounts or merge.

## Overview components and delivery simulation after 5d25368

Use the feature branch tip. Keep the actual Overview feed, field headings, glass surfaces, WorkspaceNav links, particle membrane and existing WebGL and canvas engines. Open Executive intelligence on the seeded server, try Test approval windows, then Explore layers. Select a layer and inspect connected work in Execution. The comparison is a read-only scheduling query using the caller's own projects. The shared controls and review versions remain authoritative. The static rehearsal has a separate cost and delay comparison, prerequisite navigation and version history.

Use scripts/test-delivery-review.mjs on the disposable seeded demo in addition to existing checks. MONOLITH_2D=1 selects the compatibility renderer. Save only synthetic captures. Final combined verification is in progress.

## Project records checkpoint after 831a731

The ledger, commercial drilldowns, cross-year dates, searchable documents and history, intake preview, account controls and guest entry are in the branch. See ProjectRecords, CommercialLedger, Records.module.css and Ledger.module.css. The user wants a much stronger visual pass through direct reuse of the existing Overview, field and navigation code. Follow that direction throughout Executive and Agency only. The specialist path and role protections stay. Rerun acceptance against the final export.

## Specialist workflow checkpoint after c02c23c

Codex owns both redesigns. Keep the executive decision board, layered stage diagram and agency navigation. Execution now pairs a stage navigator and draft with its expert tools, history, version comparison and sign-off. See SpecialistPath.tsx, Specialist.module.css, TeamExecution.tsx, WorkContext.tsx and ExpertDesk.tsx. The next work covers financial analysis, remaining agency views and full regression. Preserve the nine other screens and continue on the feature branch only. The build and guest check below apply to this checkpoint.

## Current checkpoint · Executive and Agency redesign

Resume from the remote tip of `feature/executive-agency-v96` in ProdigyProjectStudios/MONOLITH. The Replit preservation commit `3cd575f` is the visual baseline. Replit is stopped. The owner has asked Codex to lead a substantial front-end redesign here. This supersedes older design ownership notes. Preserve all prior functionality, the other nine screens, workspace navigation, type, field engines and the v9.6 identity. No merge to main, deployment, paid calls or real accounts. Push clean checkpoints only to this feature branch.

Read AGENTS.md, PROGRESS.md, ROADMAP.md, docs/agency-usability/BRIEF.md and REPLIT.md in that directory. The goal is a director who can resolve a risk and a specialist who can find, edit and review a deliverable without hunting through tables. Keep manual decisions, role checks, edit protection, project provenance and all model controls intact. Use the synthetic local preview instructions below. Test the UI at 1440, 1024, 768, 390 and 320 px. Save a verified commit and update this note before transferring again.

### What to pick up in the other Codex account

The owner likes the new direction. Preserve the work in `b8a9716` and the following Schedule checkpoint. The account switch is for usage limits. Continue development from GitHub without restarting the brief or referring work back to Replit.

- Executive decisions pair the next role-aware action with the selected project's release forecast and commercial impact. DeliveryStack.tsx draws a layer for each real stage. Keep the ink, mint, amber and glass treatment, hierarchy, purposeful motion and reduced-motion support. Preserve the existing measured operations and capacity fields.
- Agency uses a desktop navigation rail and an adaptive grid. My Work separates corrections, reviews and ready items from waiting and completed groups. Portfolio now has a labelled stage path. Schedule uses DeliveryTimeline.tsx and shared workload bars. Styles are scoped in Delivery.module.css. All these files are under apps/web/components.
- **Start by rebuilding and inspecting the current branch.** The local dist in the previous session predates the final changes. Follow the demo commands below with a fresh disposable database. Use the connected team demo for the decision view. Check the mobile graphic and headline spacing, review count, sticky navigation, project switcher, demo and guest notices, access to folded items, and timeline readability across years. Compare against `3cd575f`. Confirm that narrow screens retain all actions.
- **Next priority is Execution, Working brief and Expert guidance.** Bring the active draft, blockers, cited evidence, expert discussion, quality results and approval decision into a coherent specialist workspace. Preserve draft protection and version history. Then refine Commercial value, Evidence, History, Intake, Connections, guest entry and the fictional rehearsal tabs. Revisit Executive economics and supporting evidence. Review running screens repeatedly for desktop, tablet and phone. No new backend or model work requested.
- **Verification still due** includes a fresh production build, team fields in both modes, team journeys, named-role team and expert browser suites, preview session, agency browser and existing workspace regressions below. Check loss and margin presentation, project selection after Back, analyst assignments, QA correction, guest revocation and release ZIP. Preserve existing tests and fix any failures. Use only synthetic records and loopback. Do not copy secrets, session state or databases across accounts.
- Push only to the same feature branch, verify remote SHA, update HANDOVER.md and PROGRESS.md, and report any remaining gaps. Main was `8967b12` when this handoff was written.

## Prior checkpoint · Expert Intelligence and guest demonstrations

Continue on **feature/executive-agency-v96**. The expert and guest workflows extend the usability checkpoint `a8a5c90` from `bf28dac`, keeping the v9.6 workspace, production extension and `f9686c4` same-origin session fix. Fetch and check the branch before editing. See [the brief](docs/agency-usability/BRIEF.md), [eight walkthroughs and captures](docs/agency-usability/README.md), AGENTS.md and [verification results](PROGRESS.md). Keep main separate. No permanent deployment, DSP data, live accounts, paid calls or real external actions.

The [Replit handoff](docs/agency-usability/REPLIT.md) covers AI wiring and visual refinement only. Codex retains the Expert Intelligence product layer and all other engineering work.

### Expert Intelligence and access

Start with [the operator guide and code map](docs/agency-usability/EXPERT.md). Use **Execution → Expert guidance** to search the current evidence, inspect cited records, follow recommendations and save team guidance. Open **Connections** as a named administrator for single-use invitations. The 24-hour clock starts at issue. A private Cloud preview remains owner-gated.

The draft and discussion adapters share the existing opt-in provider settings. Search and quality rules operate locally. Model output always requires human verification. No live model or external account was used in development.

### What changed after the usability checkpoint

- In Executive intelligence, choose a project by deadline risk. The selected decision survives Back. The phone selector puts the action above the longer explanations. Check the margin, delivery cost and forecast label before opening **Review commercial value**. Departmental labour reductions and total delivery reductions overlap.
- **My Work** uses named identity, role and assignment across projects. Choose a discipline and queue, then open a deliverable. **Working brief** separates uploaded material from approved decisions. It follows the version references stored in the signed inputs. Rejected, superseded or mismatched versions are excluded. The execution API consumes direct dependencies and active guidance. The discussion service independently retrieves current references.
- In **Schedule**, compare the assigned contributor with the pool reservation. An administrator can match a named account, change hours and review windows, and recalculate. An unmatched name uses available generalist capacity. Extra weekdays measure a task's additional duration from bookings on its selected operator, excluding review time. Do not sum those delays across parallel tasks.
- Draft and form changes prompt before leaving. Refreshing after another person's edit requires a choice to discard local changes. Keep a separate copy before refreshing if merging by hand. No automatic merging or local persistence of team documents. A stale write retains the local draft. Review feedback, affected outputs and the new forecast appear with the work.
- For a failed QA report, follow its input links, save and approve corrections, and regenerate each reopened version. Check the preview and release ZIP against the site SHA-256. A release only authorises the package.

### Code map for this pass

`apps/web/lib/teamWork.ts` derives readiness, role-aware suggestions, URLs, standards and signed input lineage. `team.ts` describes the saved checks and digests. `TeamWorkspace.tsx`, `Workspace.tsx` and `teamEdits.ts` handle selection, form protection, refresh and feedback. `TeamPriorities.tsx`, `TeamCommercial.tsx`, `TeamExecution.tsx`, `WorkContext.tsx` and `Executive.module.css` implement the decision and delivery experience. `AgencyRun.tsx` locks rehearsal feedback during a pending decision. The existing `MyWork.tsx`, field engines and server endpoints remain in use.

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

In a second terminal, optionally run `apps/api/.venv/bin/python scripts/seed-team-demo.py` on an empty local demo. It creates three fictional projects, two initial drafts and three hand-written Brand alternatives. No sign-offs or actual savings are seeded. The preview serves the static export with the same runtime flag as the existing production gateway. Open the root with the fragment `#executive-intelligence`. Use `?agency=team#agency-operations` for direct access. This helper is for temporary testing. Keep demo databases separate from authenticated data.

### Checking a private preview

With the demo running, run `node scripts/test-preview-session.mjs` from the repository root. This Chromium regression puts the existing app behind a local gateway that requires an HttpOnly session cookie for HTML, static assets and API reads. It covers every workspace, the Northstar replay catalog, team mode, reloads and recovery after a simulated gateway 401. A direct request to port 3000 alone cannot test this constraint. The real hosted link also requires the owner's active preview session. Signing in to OpenAI authorises the private Cloud link. It supplies no MONOLITH bearer or model key. Use the current owner-only HTTPS URL for port 3000 with `HOST=0.0.0.0` on the temporary demo. Check workspace, records, report and team reads plus rendered projects and navigation. Never copy a cookie between sessions or put a preview URL in Git.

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
- Deterministic generation is the default. For a future authorised Replit connection, set MONOLITH_TEAM_AI=1, MONOLITH_MODEL_CALLS_ENABLED=1, OPENAI_MODEL and OPENAI_API_KEY or OPENAI_API_KEY_FILE in server secrets. Leave OPENAI_BASE_URL unset for the standard OpenAI endpoint. An administrator explicitly chooses the provider and confirms sharing the relevant project context. See the operator guide for the separate question and draft payloads. The provider interface in team_agents.py wraps the existing bounded Agents SDK with tools and tracing off.
- For a container-based setup, add `-f compose.team.yaml` last to the existing Compose configuration. The optional API build inherits the worker's Python image and adds Chromium, Node and local QA dependencies. The ordinary Python-only image lacks the browser runner and fails QA closed. Check resource limits before use.

### Verification and code map

After the production build, run these from the root. The field checks require a fresh seeded demo on port 3000 with the three fictional projects. The journey suite starts its own loopback API on an ephemeral port with four synthetic roles, uses a disposable database and needs `unzip`. Set `MONOLITH_QA_OUTPUT` to an external directory to retain captures. Run browser suites sequentially on small machines.

```sh
(cd apps/api && uv run --frozen pytest -q)
node --test scripts/test-agency.mjs scripts/test-live-archive-reader.mjs scripts/test-team-work.mjs scripts/test-decision-metrics.mjs
node scripts/test-executive-decisions.mjs
node scripts/test-operations.mjs
node scripts/test-team-journeys.mjs
node scripts/test-preview-session.mjs
MONOLITH_2D=1 node scripts/test-delivery-review.mjs
node scripts/test-delivery-review.mjs
MONOLITH_2D=1 node scripts/test-team-fields.mjs
node scripts/test-team-fields.mjs
MONOLITH_2D=1 node scripts/test-agency-browser.mjs
node scripts/test-agency-browser.mjs
npm run test:browser
```

For the additional three-width batch release test, use these **loopback-only test values** with a fresh disposable database, then run `node scripts/test-team-browser.mjs` and `node scripts/test-expert-browser.mjs` sequentially from another terminal. Keep other high-volume checks off the same named account to avoid the production per-minute limiter.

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

See PROGRESS.md for outcomes and limitations. The shared scheduler now covers cross-project capacity. The standalone rehearsal still schedules projects independently. Keep external effects disabled in the demo.
