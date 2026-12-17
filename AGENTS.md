# MONOLITH development rules

## Private runtime and spending

Preserve the ordinary showcase build and the separate authenticated production build. Keep launch checks provider-off. Use synthetic fixtures and a dedicated loopback database for write tests. Every Responses operation uses the shared reservation guard in monolith.inference and live_receipts. Never clear historical receipts or assume remaining usage. No paid actions, live logins, publishing or connector activation during development. See [the launch guide](docs/REPLIT-LAUNCH.md).

- Extend the Next.js workspace in apps/web. Keep hash navigation, WorkspaceNav, WorkspaceMotion, the field, typography and responsive controls. Keep the Northstar investigation, monitoring and blueprint contracts backwards compatible.
- Portable Python analysis in apps/api/monolith runs in both FastAPI and the browser worker. Run npm run prepare:runtime after changes to portable modules. Do not edit generated runtime or export files.
- Keep fictional agency fixtures and browser ledgers isolated by tenant, actor and project. Never feed fictional agency records into real connections or mix them with the current report. Use synthetic data only in tests and demos.
- Distinguish evidence, simulation and realised outcomes. Charge active effort only. Preserve version lineage, trace failed attempts and require human approval before dependent work or simulated release. No external delivery, paid services or deployment during development.
- Use npm ci, npm run typecheck, npm run build and the loopback browser suites. Run uv run --frozen pytest in apps/api. Document verification limits in PROGRESS.md and HANDOVER.md.

## Shared agency operations

- Keep browser rehearsal data in the existing local ledger. Use only named TENANT_IDENTITIES for connected work. MONOLITH_TEAM_DEMO=1 is exclusively for disposable, isolated development databases with fictional material.
- Enforce capabilities in monolith/access.py and the tenant dependency before processing input. Keep team documents, credentials, snapshots and history out of the Northstar report, source exports, request telemetry and browser storage.
- Apply project revisions under store.locked. Release locks during provider work, persist per-step claims and discard stale completions. Preserve earlier versions. A new review must name the current saved version.
- Never grant approvals through generation, a seed, a walkthrough or a retry. Require a second actor before external delivery. Keep unresolved writes blocked until checked at the provider. Keep model access opt-in. Never use live accounts in tests.
- Compute commercial results from supplied costs, paid effort and supporting records. Keep labour and total cost comparisons separate. Gate actual comparisons on a measured reference and reconciliation. Preserve signed site contents and verify the QA digest before release.
- Run the team API tests, scripts/test-team-browser.mjs and existing regression suites. See HANDOVER.md for isolated test identities and runtime prerequisites.

## Specialist work and browser checks

- Keep disciplines separate from identity permissions. Assignment records ownership. Only a matching name in the shared pool reserves that contributor. Keep approval waits out of labour totals.
- Use current signed input versions for specialist context. Keep raw source excerpts separate, preserve superseded versions in history and check the originating project on every link.
- Exercise navigation with unsaved edits, stale devices and invalid links. Use the isolated journey and field tests in HANDOVER.md. Test the owner preview separately from the local session regression. Retain only synthetic, credential-free captures.

## Expert guidance and temporary guests

- Build the expert context on the server from the selected project. Keep uploaded sources, saved work, review feedback and current approved decisions distinct. Check both the revision and the discussion cursor after provider work. Keep model use explicit and validate returned references.
- Require a human decision before activating guidance. Preserve prior versions, invalidate affected work and enforce specialist checks on the server. Never turn a discussion answer into an approval.
- Keep guest tenants isolated in the reserved `guest:` namespace. Never log invitation codes or credentials. Test expiry, revocation, simultaneous redemption, tenant boundaries and the guest UI with disposable data.

## Creative studios and demonstrations

- Keep Willow practice copy separate from project drafts, commercial records and approval controls. Preserve the difference between session pins, project alternatives and reviewed versions.
- Reuse the project forecast and departmental rates in revision simulations. A correction reference shows the guidance available to a draft. Human review determines whether the author acted on it.
- Rebuild the offline tour from synthetic captures using scripts/build-owner-tour.mjs. Use separate MONOLITH_QA_OUTPUT directories for the browser suites to prevent unrelated screenshots with matching names from replacing one another. Keep generated HTML, video, test databases and preview URLs outside the repository.
