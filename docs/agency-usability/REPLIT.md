# MONOLITH v9.6 · Replit handoff

Replit has two tasks on `feature/executive-agency-v96` — connect the existing model provider and refine the existing interface. Fetch the latest branch before starting. Keep the current Next.js workspace, FastAPI service, approvals, schedules, commercial calculations, authentication and private preview behaviour. Keep main separate. Leave deployment and live provider tests to the owner.

## Connect the existing AI path

1. Use [the shared workspace instructions](../../HANDOVER.md#named-users) with a disposable test tenant and named administrator. Keep the public rehearsal and server demo deterministic. A ChatGPT or Cloud sign-in grants no model API access.
2. Follow `apps/api/monolith/runtime_config.py` and `team_agents.py`. Configure server secrets for `OPENAI_MODEL` and either `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE`. Leave `OPENAI_BASE_URL` unset for the standard endpoint. Keep `MONOLITH_TEAM_AI` and `MONOLITH_MODEL_CALLS_ENABLED` off until the owner authorises a controlled model test. The second switch affects other model paths too. Never expose a key to Next.js, logs, screenshots or Git.
3. Exercise the existing provider boundary with a mock first. The admin-only **Use configured model** action runs the ready batch after confirmation. A single **Prepare** uses the local template. The model path supports discovery, brand, positioning, creative, search and copy. Verify that every generated draft remains unapproved and that a failed attempt is recoverable. Preserve the one-call limit per model draft, tool and tracing restrictions, and opt-in handling.
4. Retain the separate Studio investigation path and the loopback-only rehearsal suggestion path. Keep Gmail, Drive, Asana, client accounts and external delivery outside this assignment.

## Refine the existing visuals

Work in the current components and CSS modules. Preserve the typography, mint accents, navigation, motion, particle fields, Handoff Atlas, topology and text alternatives. Keep decisions and actions legible before field exploration. Use [the captures](README.md#acceptance-captures) and repeat the [browser checks](../../HANDOVER.md#verification-and-code-map) with desktop, tablet and phone widths. Verify keyboard focus, expanded fields, 2D fallback, long names, validation messages and review feedback.

## Expert Intelligence boundary

The specialist methods, quality standards, source excerpts and signed upstream decisions are ready for use in the interface. The API provider receives its existing direct approved dependencies and selected excerpts. The richer browser context is for inspection. It is never a trusted provider payload.

Codex retains product and engineering work on expert conversations, server-side context retrieval, citation and revision checks, recommendations, retention, evaluations, and any further workflow changes. Connecting a model enables draft generation only. Leave conversation controls out until a real service supports them.
