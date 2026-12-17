"""Portable event discovery for the workspace and the offline analysis worker."""

from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from statistics import median
import re
from .core import digest, group_cases, elapsed

# Each practice stream is generated in isolation and never inserted into a tenant.
EXAMPLES = {
    "logistics": [
        ("Shipment booked", "Dispatch", "Bookings"),
        ("Manifest entered", "Freight", "Terminal"),
        ("Customs review", "Compliance", "Border desk"),
        ("Load released", "Dispatch", "Fleet"),
    ],
    "finance": [
        ("Invoice received", "Accounts", "Inbox"),
        ("PO matched", "Procurement", "ERP"),
        ("Payment approved", "Treasury", "Ledger"),
        ("Payment posted", "Accounts", "ERP"),
    ],
    "production": [
        ("Lot assembled", "Fabrication", "MES"),
        ("Defect logged", "Inspection", "Quality log"),
        ("Part reworked", "Fabrication", "MES"),
        ("Lot inspected", "Inspection", "Quality log"),
    ],
    "services": [
        ("Enquiry logged", "Intake", "CRM"),
        ("Eligibility checked", "Advisory", "Registry"),
        ("Appointment assigned", "Scheduling", "Diary"),
        ("Visit confirmed", "Care", "Portal"),
    ],
}


def example(name):
    steps = EXAMPLES[name]
    rows = []
    for i in range(72):
        at = datetime(2026, 1, 1, tzinfo=timezone.utc) + timedelta(hours=i * 8)
        route = [0, 1, 2, 3] if i % 5 else [0, 1, 3]
        if i % 7 == 1:
            route = [0, 1, 2, 1, 2, 3]
        if i % 4 == 1:
            route.insert(2, 1)
        for j, k in enumerate(route):
            activity, department, system = steps[k]
            at += timedelta(
                minutes=(35 + (i * 19) % 120)
                if k != 2
                else (160 + len(name) * 52 + i % 9 * 43)
            )
            rows.append(
                dict(
                    id=f"{name}-{i}-{j}",
                    case=f"{name[:3].upper()}-{100 + i}",
                    timestamp=at.isoformat(),
                    activity=activity,
                    department=department,
                    system=system,
                    synthetic=True,
                    source=name + ".csv",
                    row=len(rows) + 2,
                )
            )
    return rows


def _edge(a, b):
    return tuple(
        (e["activity"], e["system"], e.get("department") or "") for e in (a, b)
    )


def _window(data, days, sample):
    rows = data["events"] if sample == "workspace" else example(sample)
    names = (
        {s["id"]: s["name"] for s in data["sources"]} if sample == "workspace" else {}
    )
    ordered = group_cases(rows)
    latest = max((v[-1]["timestamp"] for v in ordered.values()), default=None)
    cutoff = (
        (datetime.fromisoformat(latest) - timedelta(days=days)).isoformat()
        if latest
        else ""
    )
    groups = {k: v for k, v in ordered.items() if v[-1]["timestamp"] > cutoff}
    prior_cutoff = (
        (datetime.fromisoformat(latest) - timedelta(days=2 * days)).isoformat()
        if latest
        else ""
    )
    prior = [v for v in ordered.values() if prior_cutoff < v[-1]["timestamp"] <= cutoff]
    return latest, names, groups, prior


def discover(data, days, sample="workspace", selected=""):
    latest, names, groups, prior = _window(data, days, sample)
    previous = defaultdict(list)
    for seq in prior:
        for a, b in zip(seq, seq[1:]):
            previous[_edge(a, b)].append(elapsed(a, b))
    edges = defaultdict(list)
    paths = Counter()
    units = Counter()
    sources = set()
    provenance = set()
    systems = set()
    for seq in groups.values():
        seen = set()
        paths[tuple(r["activity"] for r in seq)] += 1
        for i, b in enumerate(seq):
            sources.add(b["source"])
            provenance.add(bool(b["synthetic"]))
            systems.add(b["system"])
            units[b.get("department") or b["system"]] += 1
            if i:
                a = seq[i - 1]
                key = _edge(a, b)
                edges[key].append((a, b, elapsed(a, b), b["activity"] in seen))
            seen.add(b["activity"])

    def reference(row):
        return {**row, "file": names.get(row["source"], row["source"])}

    result = []
    for (a, b), pairs in edges.items():
        hours = sorted(t for _, _, t, _ in pairs)
        cases = len({e["case"] for e, *_ in pairs})
        repeats = sum(repeat for *_, repeat in pairs)
        crossing = a[1] != b[1]
        handoff = bool(a[2] and b[2] and a[2] != b[2])
        review = bool(
            re.search(
                r"\b(approv\w*|review\w*|authori[sz]\w*|sign[ -]?off)\b", b[0], re.I
            )
        )
        manual = bool(
            re.search(
                r"\b(rekey\w*|manual\w*|rework\w*|re[- ]?enter\w*|correct\w*)\b",
                b[0],
                re.I,
            )
        )
        tags = [
            name
            for name, ok in [
                ("Repeat", repeats),
                ("Review", review),
                ("Manual clue", manual),
                ("System change", crossing),
                ("Handoff", handoff),
            ]
            if ok
        ] or ["Sequence"]
        complexity = 1 + int(crossing) + int(handoff) + int(review) + int(bool(repeats))
        centre = median(hours)
        samples = sorted(pairs, key=lambda p: -p[2])
        # Return bounded, inspectable pairs including the longest delay, a repeat and typical observations.
        pick = [
            samples[0],
            next((p for p in samples if p[3]), samples[-1]),
            samples[len(samples) // 2],
            samples[-1],
        ]
        proof = {
            y["id"]: dict(
                start=reference(x), end=reference(y), hours=round(t, 3), repeat=r
            )
            for x, y, t, r in pick
        }
        result.append(
            dict(
                id=digest(a, b),
                start=a[0],
                end=b[0],
                systems=[a[1], b[1]],
                departments=[a[2], b[2]],
                count=len(pairs),
                cases=cases,
                repeats=repeats,
                priorCount=len(previous[a, b]),
                priorMedian=round(median(previous[a, b]), 3)
                if previous[a, b]
                else None,
                ties=hours.count(0),
                median=round(centre, 3),
                p90=round(hours[(len(hours) * 9 - 1) // 10], 3),
                elapsed=round(sum(hours), 3),
                tags=tags,
                complexity=complexity,
                proof=list(proof.values()),
                support="Broad"
                if cases >= 30
                else "Limited"
                if cases < 5
                else "Moderate",
            )
        )
    result.sort(key=lambda s: (-s["elapsed"], -s["count"], s["id"]))
    return dict(
        sample=sample,
        days=days,
        asof=latest,
        synthetic=True in provenance,
        mixed=len(provenance) > 1,
        fingerprint=digest(sample, days, list(groups.values())),
        cases=len(groups),
        events=sum(units.values()),
        units=units,
        systems=len(systems),
        sources=len(sources),
        variants=len(paths),
        paths=[dict(steps=p, count=c) for p, c in paths.most_common(5)],
        total=len(result),
        priorCases=len(prior),
        singletons=sum(len(v) == 1 for v in groups.values()),
        signals=result[:100] + [x for x in result[100:] if x["id"] == selected],
        catalog=[{k: v for k, v in x.items() if k != "proof"} for x in result[100:]],
    )


# These are proposed contracts. Nothing below interrogates or writes to a connected system.
def options(s):
    left, right = s["systems"]
    owner = s["departments"][1] or "receiving team"
    task = s["end"]
    return [
        dict(
            title="Process redesign",
            component="Intake checklist",
            action=f"Agree the evidence required for {task} with {owner}. Assign an owner at intake and review incomplete cases daily.",
            risk="Ownership can lapse across shifts. Audit a weekly sample.",
            contract="Use the existing case register. Record owner, due time, checklist version and exception reason. No new API.",
        ),
        dict(
            title="Rules",
            component="Policy evaluator",
            action=f"After {s['start']}, validate required fields for {task} against a versioned policy. Queue exceptions for {owner}.",
            risk="A stale policy may misroute cases. Expire rules without an owner.",
            contract="POST /checks {case_id, policy_version, fields} → missing[], reason_codes[], review_required. Reject unknown policy versions.",
        ),
        dict(
            title="Integration",
            component="Handoff adapter",
            action=f"Stage a read-only extract from {left}. Match the case ID and prepare a reconciled {right} review packet.",
            risk="Identifier mismatch or replay. Block ambiguous joins and deduplicate by tenant and event.",
            contract="POST /packets {source_event_id, case_id, mapping_version} → packet_id, checksum, match_status. A repeated key returns the original packet.",
        ),
        dict(
            title="AI assistance",
            component="Evidence assistant",
            action=f"Draft a summary for {task} from authorised evidence in {left}. Show references beside every assertion.",
            risk="Unsupported claims and sensitive inputs. Redact, cap cost, require citations and abstain on gaps.",
            contract="POST /drafts {case_id, allowed_refs[], budget} → draft, citations[], abstain. No tools or automatic actions. Require explicit provider opt-in.",
        ),
        dict(
            title="Custom software",
            component="Case service",
            action=f"Build a shared queue from {s['start']} to {task}. Let {owner} claim cases, resolve exceptions and track deadlines.",
            risk="A parallel source of truth can drift. Reconcile against source versions before every state change.",
            contract="POST /cases/{id}/claims {expected_version, owner_id} → version, expiry. Return 409 on conflict. Store append-only case transitions.",
        ),
    ]


def decision_basis(s):
    """A replayable reading of one observed edge, independent of proposed costs."""
    shortest = min(s["proof"], key=lambda pair: pair["hours"])
    if s["cases"] < 5:
        priority = "Observe more cases before investing. A few journeys can dominate the total."
    elif s["ties"]:
        priority = f"Check source order first. {s['ties']} pairs share a timestamp."
    elif s["repeats"]:
        priority = f"Classify {s['repeats']} revisits. A mandatory second check can look like rework."
    elif s["p90"] > 2 * s["median"]:
        priority = "Inspect the slow tail separately. Compare the longest cases with typical ones."
    else:
        priority = "Check frequency against routine handling time. A frequent step can accumulate hours even when each case moves quickly."
    return dict(
        version=1,
        priority=priority,
        counterexample=dict(start=shortest["start"]["id"],end=shortest["end"]["id"],hours=shortest["hours"]),
        baseline="Keep the current process as a matched control. Incremental build cost and benefit are both zero. Current operating cost is unknown.",
        measurement="Separate hands-on minutes, queue time and off-hours. Event gaps alone cannot price labour.",
        tests=[
            "Observe one shift first. If ownership and intake are already clear, check upstream delays before changing the process.",
            "Trial an intake checklist first. Automate only stable rules with a named policy owner and reviewed exceptions.",
            "Compare a manual extract first. Confirm duplicate entry, read permissions and unique matching keys on both systems.",
            "Try a template and rules first. Require an unresolved judgement task, authorised sources, a spend cap and a cited review sample.",
            "Trial the existing queue first. Document the missing control and verify the source of truth and maintenance owner before building.",
        ],
        gate="Proposed pilot gate · Compare at least 30 matched cases per group. Require lower median active minutes or elapsed time, no higher exception rate and zero unauthorised actions. Stop on failure and restore the manual queue.",
    )


def enrich(report):
    for signal in report["signals"]:
        signal["options"] = options(signal)
        signal["basis"] = decision_basis(signal)
    return report


def trace(data, days, sample, signal, compare="", offset=0, search=""):
    """Read bounded full-case context without sending every source row to a chart."""
    _, names, groups, _ = _window(data, days, sample)
    hits = []
    cohorts = [set(), set()]
    buckets = [0] * 6
    counts = Counter()
    for case, seq in groups.items():
        seen = set()
        for i, b in enumerate(seq):
            if i:
                a = seq[i - 1]
                key = digest(*_edge(a, b))
                if key == compare:
                    cohorts[1].add(case)
                if key == signal:
                    cohorts[0].add(case)
                    h = elapsed(a, b)
                    buckets[sum(h >= limit for limit in (1, 4, 12, 24, 48))] += 1
                    revisit = b["activity"] in seen
                    counts["revisit" if revisit else "first"] += 1
                    if search.casefold() in case.casefold():
                        hits.append((h, case, i, revisit))
            seen.add(b["activity"])
    hits.sort(key=lambda hit: (-hit[0], hit[1], hit[2]))
    rows = []
    for h, case, i, repeat in hits[offset : offset + 12]:
        seq = groups[case]
        lo = max(0, i - 5)
        rows.append(
            dict(
                case=case,
                hours=round(h, 3),
                repeat=repeat,
                shared=case in cohorts[1],
                index=i - lo,
                skipped=lo,
                total=len(seq),
                events=[
                    dict(
                        id=x["id"],
                        activity=x["activity"],
                        system=x["system"],
                        timestamp=x["timestamp"],
                        file=names.get(x["source"], x["source"]),
                        row=x["row"],
                    )
                    for x in seq[lo : i + 5]
                ],
            )
        )
    return dict(
        fingerprint=digest(sample, days, list(groups.values())),
        rows=rows,
        matches=len(hits),
        buckets=buckets,
        shared=len(cohorts[0] & cohorts[1]),
        unique=len(cohorts[0] | cohorts[1]),
        first=counts["first"],
    )
