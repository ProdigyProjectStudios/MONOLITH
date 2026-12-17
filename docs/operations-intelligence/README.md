# Operations intelligence

Open **Discover → Operations intelligence** or `#operations-intelligence`. This is the general workflow for deciding where a software investment might help. The Northstar investigation, monitoring, business map, technical dossier and agency workflows keep their existing routes.

## Product captures

| Dashboard | Desktop | Phone |
| --- | --- | --- |
| Pulse | [1440 px](Pulse.webp) | [390 px](Pulse-mobile.webp) |
| Opportunities | [1440 px](Opportunities.webp) | [390 px](Opportunities-mobile.webp) |
| Evidence | [1440 px](Evidence.webp) | [390 px](Evidence-mobile.webp) |
| Economics | [1440 px](Economics.webp) | [390 px](Economics-mobile.webp) |
| Solution | [1440 px](Solution.webp) | [390 px](Solution-mobile.webp) |
| Decisions | [1440 px](Decisions.webp) | [390 px](Decisions-mobile.webp) |

Chromium captured these screens in the fictional workspace before any review. Each illustrates a proposed investigation. Financial estimates are simulations.

## Walk through a decision

1. **Pulse** shows the current event window. Select an origin system to cycle through its displayed links, or choose the destination directly. The amber link is the current selection. Switch between elapsed time and frequency. Width reflects the relative size of the selected metric on a square-root scale. The centre shows the selected link’s share across all transitions in the window, including those outside the drawing. The drawing shows up to six transitions including the selection. Below the chart, select a department or system to see its highest-ranked links.
2. **Opportunities** shows eight ranked transitions at a time. Choose elapsed time, typical interval, frequency or complexity. Each independent glass stack uses a linear height scale from zero to the largest displayed value. Both rows on a phone use the same scale. See the [tablet capture](Opportunities-tablet.webp). Search labels, filter by signal or department and select a stack or list row. The percentage shows the selected link’s share of elapsed time within the filter, or its share of workspace cases for the other metrics. The effort matrix groups elapsed time by complexity. Select a group repeatedly to inspect its members.
3. Choose **Compare links** to pin the current transition. Pick another row to inspect B minus A and compare the number of cases in both groups with the number in either group. A shared case warrants a review of duplicated effort. It does not prove that the two activities represent the same work.
4. **Evidence** shows the duration distribution and a comparison with the immediately preceding window. Select a nonempty interval to restrict the explorer to that duration, then inspect the records. The cell legend scales for larger samples. Pin one interval to compare it with another across pages. A case ID search resets the duration filter. The explorer accepts partial case IDs, sorts occurrences by interval and pages through 12 at a time. Select a row to inspect the two highlighted events and up to four neighbours on each side. Tied timestamps use the event ID as a tiebreaker. Previous and current medians need at least five observations each and a positive previous median for a percentage change.
5. Switch between Process, Engineering and Finance for rule-based advice. These checks are available offline. A configured server administrator may explicitly request one model review of the aggregate figures. See the controls below.
6. **Economics** starts with one transition. Drag across the chart or focus the chart and use the arrow keys to inspect cumulative cash month by month. The side scenarios use adoption 20 percentage points above and below the current rate, capped at 0% and 100%. These are sensitivity scenarios. Test threshold sets the lowest whole percentage adoption that would cover five years of costs. If full adoption falls short the view reports “Out of reach”. Select a second intervention to copy the active inputs. Enter its own cost, coverage and adoption and check the five-year net of each alternative. Switching back restores the original inputs. Set cashable share and avoided errors to zero to demonstrate that capacity can be released while cash flow turns negative.
7. **Solution** compares process changes, rules, integration, AI assistance and custom software. Select any layer or label in the exploded architecture. Switch to Exception to inspect failure handling and rollback at intake, intervention, human review and reconciliation. This is a proposed design and does not execute a change. Check financial assumptions for the chosen design. Actual interfaces and costs require validation before implementation.
8. **Decisions** records the owner, rationale and frozen version. The working proposal shows the next draft with a simulated forecast. Review applies to the saved version. Open the stages above the draft for the requirements or the latest version’s recorded reasons. An optional alternative design contributes to the checklist but is never required for approval. The server calculates the selected and alternative projections. A current approval unlocks an engineering JSON packet and a plain-text implementation brief. The JSON is the detailed record. A new version supersedes the earlier decision. Approval never authorises delivery.
9. Record a pilot start and comparable before/after active minutes, period, volume and evidence note. The register compares user-reported hours to the forecast for the same volume. A slower pilot correctly returns negative hours. A different named reviewer with decision permissions can enter comparable baseline spend, actual running spend, implementation paid and a ledger reference. Reviewed net is baseline less running spend and implementation paid for the cohort. There is no conversion from hours to realised cash. The reviewer must check the ledger externally. The single-actor demo cannot perform a second-person review.

## Optional model review

The provider boundary remains disabled by default. Configure a named administrator, the existing explicit or Replit-managed OpenAI connection and MONOLITH_MODEL_CALLS_ENABLED=1 only in a separately authorised environment. The request requires confirmation, a current evidence fingerprint and an allowlisted lens. Only aggregate counts, durations, comparison statistics and predefined categories enter the prompt. No raw case IDs, user text, activity names, file names or documents are included. No tools, tracing, automatic retry or writeback are permitted. A malformed response, unknown evidence key or changed fingerprint discards the result. The application records review attempts in the audit history. The reply is advisory and does not change approvals. Tests exercise the actual SDK via a synthetic HTTP transport.

## How to interpret the figures

The analysis uses cases whose last event falls in the chosen window through the latest event. It retains earlier steps of those cases. It orders tied timestamps by event ID. The elapsed time for a transition is the sum of intervals across occurrences. It includes nights, parallel work, queues and time off. It does not measure effort. Source count covers event sources represented in the window. PDF-only material does not form a transition.

The initial response includes detailed evidence for the first 100 links plus summary rows for the rest. Selecting a later link retrieves its detailed evidence. A link includes both endpoint activities, systems and department labels when present. A revisit means the destination activity has already occurred in the same case. Review and manual clues use English labels. Minimum case thresholds describe breadth of evidence. Neither breadth nor rank is a probability of success. Check ambiguous case IDs, ties and overlapping data before accepting a recommendation.

Annualised volume assumes the analysis window represents a full period. For imported or mixed data the other economic inputs start at zero. Purely fictional examples use illustrative starting inputs. Replace them with relevant figures. A model applies to one link at a time. Never add scenarios that share work.

- Effective annual occurrences = volume × eligible share × adoption.
- Released hours = effective occurrences × removable active minutes ÷ 60.
- Capacity value = released hours × loaded hourly cost.
- Annual cash benefit = capacity value × cashable share + effective occurrences × avoided error rate × non-labour cost per error.
- Net cash = annual benefit less recurring operating, maintenance and model expense. Cumulative net subtracts implementation once. Five-year ROI divides five-year net by total five-year costs. Payback assumes level annual net flows. The forecaster excludes discounting, tax, seasonality and ramp-up.

## Isolation and verification

The current workspace runs the same portable Python discovery code in FastAPI and the browser worker. The four isolated examples bypass tenant events and cannot be submitted for approval. They cover freight, payables, manufacturing and field services. Changing the sample leaves the original report intact. A stage link can carry the selected sample, window and transition ID. Unsubmitted edits are in memory. Reopen saved assumptions from Decisions.

Server proposals and pilot observations require a named writer. Review requires the existing decision capability. Approved export requires workspace read access and the latest revision. No guest access is added. The disposable demo identity can rehearse decisions on purely fictional data with the development flag. The blueprint review is distinct from an approval to deliver anything externally. A changed evidence fingerprint blocks approval. The register reopens the original window against the current data. If a link disappears from the current data entirely, its version history remains available to authorised readers through the API.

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
