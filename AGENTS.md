# MONOLITH development rules

- Extend the Next.js workspace in apps/web. Keep hash navigation, WorkspaceNav, WorkspaceMotion, the field, typography and responsive controls. Keep the Northstar investigation, monitoring and blueprint contracts backwards compatible.
- Portable Python analysis in apps/api/monolith runs in both FastAPI and the browser worker. Run npm run prepare:runtime after changes to portable modules. Do not edit generated runtime or export files.
- Keep agency fixtures and ledgers isolated by tenant, actor and project. Never feed agency records into real connections or mix them with the current report. Use synthetic data only in tests and demos.
- Distinguish evidence, simulation and realised outcomes. Charge active effort only. Preserve version lineage, trace failed attempts and require human approval before dependent work or simulated release. No external delivery, paid services or deployment during development.
- Use npm ci, npm run typecheck, npm run build and the loopback browser suites. Run uv run --frozen pytest in apps/api. Document verification limits in PROGRESS.md and HANDOVER.md.
