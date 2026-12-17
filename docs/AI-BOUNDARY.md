# Inference controls and coverage

All deployment switches default to off. Live verification is outstanding for every row. The browser showcase, server demo, guests and Willow exercises use deterministic execution. Named administrators choose model work explicitly. API calls indicate intent with the live mode, provider, explore value, use_ai flag or confirmed advice action. Rehearsal has a separate suggestion endpoint. No navigation or polling action purchases inference.

## Capability and cost map

Let I be MONOLITH_INPUT_TOKENS_PER_CALL, O the configured per-call output limit (default 2,500), R the run output limit (80,000), and C the call limit per run (64). Each worst case holds up to n × (I input + O output). The run also enforces R and the individual dispatch caps below. All rows use the same server-side OPENAI_MODEL and Responses transport. No alternate model selection, upgrades or automatic retry.

| Allowlist entry and trigger | Deterministic path | Permitted model context and validation | Worst case and failure | Synthetic checks |
| --- | --- | --- | --- | --- |
| investigation · Studio live run | Saved evidence, six stages, simulations | Read-only scoped tools, authorised case and document evidence, independent reviewers, tool receipts and schema checks | C calls per attempt, eight turns per specialist. Stop and retain attempt on denial. Default C exceeds the validation ceiling. | Managed HTTP replay with test-only ceiling, provider contract and budget |
| analysis · AI analysis | Mining and ranking | Five read-only specialist passes, observed candidates and referenced records, inspected citations only | min(C,30), six turns per pass. Invalid citation fails the run. | Managed HTTP |
| operations · confirmed Evidence review | Rule-based lenses | Aggregate frequency, duration, quality and history only. Structured advice, known citations, fingerprint rechecked | One, min(O,1000). Discard stale or invalid answer. | Managed HTTP including timeout and malformed output |
| draft · explicitly selected team run | Local templates | Latest scoped excerpts, page names, signed prerequisites, approved guidance and creative limits. Validate draft before review. No tools. | One per ready writing job, at most six total writing stages per project pass. Reserve the entire ready writing batch. Failed claims stay retryable. | Managed HTTP and team API |
| alternatives · confirmed exploration | Save and compare concepts or page text | Saved stage or page, selected passage, scoped context and approved inputs. Three distinct options from one response. | One. Reject malformed or stale sets without changing the saved draft. | API fixture, browser mock |
| expert · model question | Project search | Ranked authorised evidence and discussion context. Validate references, revision and cursor. | One. Keep prior discussion on failure. No automatic memory or sign-off. | Managed HTTP, expert isolation |
| rehearsal · local suggestion | Local agency simulation | Supplied synthetic discovery and brand only, explicit 127.0.0.1 endpoint, no managed proxy | One. Disallow hosted endpoints. | Endpoint restriction tests |

Project production, website QA, handoffs, schedules, ledgers, approvals and release remain deterministic. Draft, expert, alternatives, rehearsal and aggregate advice have no tools. The SDK disables tracing and storage, HTTP retries and redirects. A stage can issue further authorised tool turns within its reservation. The existing credential order is file, explicit environment key, then a complete Replit key and URL pair. Readiness reports conflict descriptions without values. Confirm the selected endpoint supports POST /responses, store=false, max_output_tokens and usage metadata. Tool use and structured output additionally need endpoint-specific testing. The managed HTTP fixtures do not establish this compatibility.

## Shared allowance

Use the same SQL database, pricing and settings for the API and worker. Missing or invalid settings fail closed at the transport. Configure privately, only after authorisation.

- MONOLITH_MODEL_CALLS_ENABLED=1 and a comma-separated MONOLITH_INFERENCE_WORKFLOWS subset of the table. Team work also requires MONOLITH_TEAM_AI=1. Rehearsal also requires MONOLITH_AGENCY_LOCAL_MODEL=1. Keep all three at 0 during setup.
- MONOLITH_VALIDATION_PRIOR_CALLS is the verified count preceding this database across all environments. MONOLITH_VALIDATION_CALL_LIMIT is a cumulative ceiling including those attempts, at most 20. Never infer the historical balance from an empty checkout. Run one validation environment at a time. Never reset a ledger to obtain more calls.
- MONOLITH_INFERENCE_BUDGET_USD is the separately authorised remaining inference allocation at the start of this database. OPENAI_MODEL_PRICING_JSON must contain the exact configured model with positive input_per_million_usd and output_per_million_usd rates. Use conservative rates inclusive of applicable provider overhead. Unknown billing units or non-token charges block approval. The first reservation fixes the cumulative limits. Inconsistent workers cannot issue new requests.
- Set MONOLITH_INPUT_TOKENS_PER_CALL only with a verified text token envelope for that endpoint. The guard checks the entire serialised request in UTF-8 bytes plus 1,024 protocol units against I. This is a conservative proxy. Unknown provider-side expansion needs independent controls. Excess reported usage blocks future dispatch.
- The API and RQ share one store.locked transaction namespace. Each reservation commits before network dispatch. The ledger contains workflow, counts, UTC time, state and micro-USD only. Unused calls are released after a normal return. A failed or uncertain attempt retains its upper bound. Interrupted batches retain the reservation. Reconcile held amounts against provider records before any further allocation. There is no automatic refund or ledger reset.
- From apps/api run `uv run --frozen python -m monolith.inference status` against the intended database. Use `pause` instead of `status` for an immediate database-wide stop on new dispatches. Turn the switches off on both services and restart. Already submitted requests can still be billed. Only the operator can use the local CLI. Resume requires separate authorisation.

The smoke command in scripts/live-ai-workspace.py requires explicit confirmation, historical usage, a priced envelope and capacity for both requests. It restricts its child to draft and expert and a cumulative increase of two. Its local historical ledger cannot observe another host. Do not use a normal Studio live run as a smoke test. These are application controls, independent of provider billing limits, taxes, hosting and the owner's EUR 20 total ceiling.

## Decision evaluation v1

Run `apps/api/.venv/bin/python scripts/evaluate-decisions.py` from the root after the frozen development sync. The versioned synthetic manifest in `apps/api/tests/fixtures/interventions-v1.json` includes explicit test references for cases already covered by integration suites. Run `tests/test_managed_provider_coverage.py` separately to exercise the SDK through a synthetic HTTP transport.

| Challenge | Required outcome |
| --- | --- |
| Ordinary, sparse, tied and repeated transitions | Show matching source pairs, an alternative interpretation and a next check. Treat a 30-case comparison as a proposed pilot minimum. It does not establish statistical power. |
| Duplicate, foreign, stale or uncited input | Reject unauthorised or invalid work and keep prior versions. |
| Long gaps with zero active minutes | No priced labour. Compare no change, process, policy, integration, assistance and custom software. Stress the proposed forecast at half adoption and zero cashable labour. |
| Creative drift | Check the substituted page inside the full site or the proposed visual direction alongside the brief. Reject generated batches with explicit phrase or length violations. Surface conflicting standards before provider dispatch. |
| Out-of-bounds usage | Retain a hold and stop subsequent inference pending investigation. |

A standards check cannot prove factual accuracy, suitable tone, positioning or audience fit. A reviewer must compare each version to the signed client record. Expert discussion remains separate from approved guidance. Schedule and margin explanations reuse the selected capacity revision, project versions and departmental rates. Shorter waits imply no pay reduction.

Before any expanded evaluation, obtain separate approval, authoritative costs and an allocation within the remaining combined validation count. Freeze a disjoint synthetic holdout. Have two reviewers score the same inputs blind for source support, intent, voice, novelty and editing time. Record refusals, incorrect citations, cost and latency per accepted output. Reject unsafe outputs regardless of average score. Require measured benefit before reconsidering any provider change. Mock results establish wiring only.
