# Executive Intelligence and Agency Operations

## Run the branch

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
