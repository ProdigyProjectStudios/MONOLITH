# Operations intelligence

Open **Discover → Operations intelligence** or `#operations-intelligence`. This is the general workflow for deciding where a software investment might help. The Northstar investigation, monitoring, business map, technical dossier and agency workflows keep their existing routes.

## Product captures

[Pulse](Pulse.webp) · [Opportunities](Opportunities.webp) · [Evidence](Evidence.webp) · [Economics](Economics.webp) · [Solution](Solution.webp) · [Decisions](Decisions.webp)

All six images are Chromium captures of the fictional workspace before any review. They illustrate the flow without implying a customer outcome.

## Walk through a decision

1. **Pulse** shows the current event window. Choose an origin-to-activity line to see the total elapsed time, distribution and affected cases. Width reflects frequency. The amber link has the greatest elapsed time. The drawing shows up to six transitions including the selection. Below the chart, select a department or system to see its highest-ranked links.
2. **Opportunities** groups links by elapsed time and a screening score. Select a group again to move through its members. Use the list to rank by typical delay, total time, frequency or revisits. A system change may justify investigating an integration. It does not establish duplicate manual entry.
3. **Evidence** exposes up to four timestamped event pairs with case IDs, source rows and provenance. The prompts for process, architecture and finance review use deterministic checks. Confirm working hours, queue rules, staffing and sampled active time with the process owner.
4. **Economics** starts with one transition. Use the fictional Northstar scenario to test adoption, eligibility, staff cost, cashable share, avoided errors and implementation cost. Compare the three- and five-year totals, break-even period and five-year return. Try setting the cashable share and avoided errors to zero. Capacity can still be released while cash flow turns negative.
5. **Solution** compares a process change, explicit rules, an integration, an AI-assisted review or custom software. Select a component to inspect its responsibility, assumptions and failure handling. The diagram describes a potential design. Confirm actual systems, security boundaries and build costs before proposing it.
6. **Decisions** records an accountable owner, rationale and frozen version. Reviewers see the saved assumptions and evidence before deciding. A current approval unlocks a JSON engineering packet with alternatives, proposed data contracts, acceptance checks and controls. A new version supersedes the earlier decision. There is no provider execution, release or external delivery.
7. Record a pilot start and comparable before/after active minutes, period, volume and evidence note. The register compares user-reported hours to the forecast for the same volume. A slower pilot correctly returns negative hours. A measured entry is a report by the operator. Independent verification and cash reconciliation are separate work.

## How to interpret the figures

The analysis uses cases whose last event falls in the chosen window through the latest event. It retains earlier steps of those cases. It orders tied timestamps by event ID. The elapsed time for a transition is the sum of intervals across occurrences. It includes nights, parallel work, queues and time off. It does not measure effort. Source count covers event sources represented in the window. PDF-only material does not form a transition.

Results show up to 100 links ranked by total elapsed time. A link includes both endpoint activities, systems and department labels when present. A revisit means the destination activity has already occurred in the same case. Review and manual clues use English labels. Minimum case thresholds describe breadth of evidence. Neither breadth nor rank is a probability of success. Check ambiguous case IDs, ties and overlapping data before accepting a recommendation.

Annualised volume assumes the analysis window represents a full period. For imported or mixed data the other economic inputs start at zero. Purely fictional examples use illustrative starting inputs. Replace them with relevant figures. A model applies to one link at a time. Never add scenarios that share work.

- Effective annual occurrences = volume × eligible share × adoption.
- Released hours = effective occurrences × removable active minutes ÷ 60.
- Capacity value = released hours × loaded hourly cost.
- Annual cash benefit = capacity value × cashable share + effective occurrences × avoided error rate × non-labour cost per error.
- Net cash = annual benefit less recurring operating, maintenance and model expense. Cumulative net subtracts implementation once. Five-year ROI divides five-year net by total five-year costs. Payback assumes level annual net flows. The forecaster excludes discounting, tax, seasonality and ramp-up.

## Isolation and verification

The current workspace runs the same portable Python discovery code in FastAPI and the browser worker. The four isolated examples bypass tenant events and cannot be submitted for approval. They cover freight, payables, manufacturing and field services. Changing the sample leaves the original report intact. A stage link can carry the selected sample, window and transition ID. Unsubmitted edits are in memory. Reopen saved assumptions from Decisions.

Server proposals and pilot observations require a named writer. Review requires the existing decision capability. Approved export requires workspace read access and the latest revision. No guest access is added. The disposable demo identity can rehearse decisions on purely fictional data with the development flag. The blueprint review is distinct from an approval to deliver anything externally. A changed evidence fingerprint blocks approval. The register reopens the original window against the current data. If a link drops outside the latest top 100, its version history remains available to authorised readers through the API.

Run from the repository root after installing the dependencies in the handover.

```sh
npm run prepare:runtime
npm run typecheck
npm run build
node --test scripts/test-solutions.mjs
node scripts/test-discovery-offline.mjs
(cd apps/api && uv run --frozen pytest -q)
```

For the connected test start a fresh disposable loopback instance. This test submits a fictional proposal, records a test decision, downloads the packet and records a fictional pilot. Never point it at a shared review server.

```sh
scratch=$(mktemp -d)
HOST=127.0.0.1 PORT=9017 MONOLITH_TEAM_DEMO=1 DATABASE_URL="sqlite:///$scratch/qa.db" apps/api/.venv/bin/python scripts/preview-team.py
```

In another terminal run `node scripts/test-solution-browser.mjs`. Optionally set MONOLITH_QA_OUTPUT to an empty directory outside the repository. Stop the disposable server after the test. The preview for owner review should have its own fresh database without decisions.
