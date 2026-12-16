# MONOLITH v9.6 · Replit handoff

Replit has two tasks on `feature/executive-agency-v96` — connect the existing model provider and refine the existing interface. Fetch the latest branch before starting. Keep the current Next.js workspace, FastAPI service, approvals, schedules, commercial calculations, authentication and private preview behaviour. Keep main separate. Leave deployment and live provider tests to the owner.

## Connect the existing AI path

1. Use [the shared workspace instructions](../../HANDOVER.md#named-users) with a disposable test tenant and named administrator. Keep the public rehearsal and server demo deterministic. A ChatGPT or Cloud sign-in grants no model API access.
2. Follow `apps/api/monolith/runtime_config.py` and `team_agents.py`. Configure server secrets for `OPENAI_MODEL` and either `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE`. Leave `OPENAI_BASE_URL` unset for the standard endpoint. Keep `MONOLITH_TEAM_AI` and `MONOLITH_MODEL_CALLS_ENABLED` off until the owner authorises a controlled model test. The second switch affects other model paths too. Never expose a key to Next.js, logs, screenshots or Git.
3. Exercise the existing provider boundary with a mock first. The administrator’s **Use configured model** action runs the ready batch after confirmation. A single **Prepare** uses the local template. The model path supports discovery, brand, positioning, creative, search and copy. Verify that every generated draft remains unapproved and that a failed attempt is recoverable. Preserve the one-call limit per model draft, tool and tracing restrictions, and opt-in handling.
4. Retain the separate Studio investigation path and the loopback-only rehearsal suggestion path. Keep Gmail, Drive, Asana, client accounts and external delivery outside this assignment.

## Refine the existing visuals

Work in the current components and CSS modules. Preserve the typography, mint accents, navigation, motion, particle fields, Handoff Atlas, topology and text alternatives. Keep decisions and actions legible before field exploration. Use [the captures](README.md#acceptance-captures) and repeat the [browser checks](../../HANDOVER.md#verification-and-code-map) with desktop, tablet and phone widths. Verify keyboard focus, expanded fields, 2D fallback, long names, validation messages and review feedback.

## Existing Expert Intelligence implementation

The [expert workflow](EXPERT.md) is implemented. Both the draft and discussion paths use `AgentProvider` in `team_agents.py`. Credentials, feature switches and the existing call budget apply to both. Keep the one-call limit, disabled tool access and tracing controls. **Ask configured model** is visible only to a named administrator with a configured provider. The response contract is a JSON object with a plain-text `answer` and a nonempty `refs` array drawn from the request records. Preserve the server's checks for unexpected references, stale revisions and newer messages.

Check the disabled path with local project search first. Run the synthetic provider tests in `apps/api/tests/test_team_expert.py` before an owner-authorised live check. Verify that only approved guidance reaches the draft adapter, that a model answer stays in the discussion, and that no guest or public demo can invoke the provider.

Codex owns the product workflows, expert memory, evidence retrieval, recommendations, evaluations, guest access, permissions and release logic. Keep changes confined to the provider connection and visual refinement. Do not send invitations, add accounts, enable paid inference or deploy during this handoff.

## Replit pass · results

**Provider connection.** `runtime_config.py` now also recognises a Replit-managed OpenAI credential (`AI_INTEGRATIONS_OPENAI_API_KEY` with `AI_INTEGRATIONS_OPENAI_BASE_URL`). It is used only when no explicit `OPENAI_API_KEY` or `OPENAI_API_KEY_FILE` is set, the managed key is only ever sent to the managed endpoint (an `OPENAI_BASE_URL` override is ignored for it), and credential status reports the source as `replit`. Nothing else changed: both `MONOLITH_TEAM_AI` and `MONOLITH_MODEL_CALLS_ENABLED` stay off by default, the one-call limit, tool and tracing restrictions and administrator-only `models:run` are untouched, and guests and the public demo cannot reach the provider. Synthetic-provider tests cover the managed path (`test_live_runtime.py::test_replit_managed_openai_is_server_side_and_never_mixed`, `test_team_expert.py::test_replit_managed_provider_is_opt_in_and_admin_only`). No live calls were made: the Replit-managed OpenAI connection was not available in this workspace, so the owner-authorised capped live check remains open.

**Visual refinement.** Executive intelligence is now a command centre: delivery decisions first, then measured operations. Every figure carries an evidence basis. Measured and reconciled values use a solid teal register; forecasts and simulations use a dashed amber register (`Basis.tsx`). Agency operations gains a calmer context bar, segmented view tabs, a project hero with the forecast release marked as forecast, status dots in My Work and the deliverable list, a document-style draft editor, a distinct approval panel, pass/blocked/advisory markers on quality checks, and a focused guest entry. All changes are confined to the Executive and Agency components and `Executive.module.css`; other views are unchanged.

**Running on Replit.** Pytest must run as `python -m pytest` with `DATABASE_URL` unset and `CHROMIUM_PATH` set (the console-script wrapper breaks the isolated PDF subprocess). Browser suites expect `scripts/preview-team.py` on port 3000 with a fresh seeded demo; `scripts/seed-team-demo.py` accepts `MONOLITH_SEED_ORIGIN`. The journey suite accepts `MONOLITH_TEST_PYTHON`.
