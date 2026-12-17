"""Approved project knowledge, evidence retrieval and reproducible draft checks."""

import re
from collections import Counter

from .team_intake import SOURCES
from .team_planning import STEPS

METHOD = {
    "scope": "Identify the audience, intended outcome, exclusions and evidence gaps before estimating.",
    "brand": "Separate documented voice and visual constraints from proposed choices. Confirm usage rights.",
    "cost": "Compare estimated labour and extras with the fee. Confirm the revision allowance.",
    "position": "Connect an audience need to one promise that the discovery evidence supports.",
    "map": "Reconcile every proposed page with the scope and fee before writing metadata.",
    "creative": "Translate positioning into hierarchy, colour contrast and permitted imagery.",
    "seo": "Match one search intent to each page. Give each a distinct title and description.",
    "copy": "Use the signed positioning and page intent. Check claims and one next action per page.",
    "build": "Compare the preview with the signed copy, navigation, metadata and visual direction.",
    "qa": "Trace failures to the saved build and affected page. Correct the input and repeat the check.",
    "review": "Request consolidated feedback from the owner. Confirm claims, rights and consent.",
    "launch": "Verify client acceptance, rights, routing and rollback against this exact build.",
}


def descendants(step):
    found = {step}
    for key, (_, _, _, deps) in STEPS.items():
        if found.intersection(deps):
            found.add(key)
    return [k for k in STEPS if k in found]


def active(p, step):
    return [
        item
        for item in p.get("knowledge", [])
        if item["status"] == "approved" and step in item["targets"]
    ]


def conflict(p, step, brief=None):
    """Only prove contradictions in explicit constraints, never infer intent from prose."""
    rules = [item for item in active(p, step)
             if item["kind"] == "standard" and item["step"] == step]
    required = [item["value"].casefold() for item in rules if item["rule"] in ("include", "each")]
    forbidden = [item["value"].casefold() for item in rules if item["rule"] == "exclude"]
    if brief:
        required.append(brief["include"].casefold())
        forbidden.append(brief["exclude"].casefold())
    if any(b and b in a for b in forbidden for a in required):
        return "Guidance conflict. Required wording contains an excluded phrase. Ask the owner to resolve it before drafting."
    limits = [int(item["value"]) for item in rules if item["rule"] == "length"]
    if limits and any(len(a) > min(limits) for a in required):
        return "Guidance conflict. Required wording exceeds the line limit. Review the approved standards."
    return ""


def quality(p, step, text, report):
    """Only explicit specialist rules prevent sign-off. Built-in checks are advisory."""
    checks = []

    def check(label, passed, rule=None):
        checks.append({"label": label, "passed": passed, "rule": rule})

    lines = text.splitlines()
    if step == "seo":
        for i, label in enumerate(("titles", "descriptions")):
            values = [line.split("|", 1)[i].strip().casefold() for line in lines]
            repeated = {v for v, count in Counter(values).items() if count > 1}
            pages = [
                page
                for page, v in zip(p["pages"], values, strict=True)
                if v in repeated
            ]
            check(
                "Distinct " + label + (" · check " + ", ".join(pages) if pages else ""),
                not pages,
            )
    elif step == "copy":
        openings = [" ".join(line.casefold().split()[:5]) for line in lines]
        check("Distinct page openings", len(set(openings)) == len(openings))
        check("Check absolute promises", not re.search(
            r"\b(always|guaranteed?|never|fastest|best)\b", text, re.I))
        for page, line in zip(p["pages"], lines, strict=True):
            check(
                f"{page} · recognisable next action",
                bool(
                    re.search(
                        r"\b(contact|explore|get|call|book|visit|read|learn|start|request|find|talk|ask|join|download|apply|send|view|discover)\b",
                        line,
                        re.IGNORECASE,
                    )
                ),
            )
    elif step == "qa":
        check(
            "Saved website passed automated QA", bool(report and not report["failures"])
        )
    elif step == "creative":
        check("Six-digit colour specified", bool(re.search(r"#[\dA-Fa-f]{6}\b", text)))
    elif step == "cost":
        check("Project fee supplied", p["budget"]["fee"] is not None)
    elif step in ("map", "review"):
        check(
            "All page names present",
            all(page.casefold() in text.casefold() for page in p["pages"]),
        )
    elif step == "build":
        check(
            "Production manifest covers the expected page count",
            text.startswith(f"{len(p['pages'])} responsive HTML pages"),
        )
    else:
        cues = {
            "scope": ("Scope or deliverables", r"scope|deliver|pages|site"),
            "brand": ("Voice or tone specified", r"voice|tone"),
            "position": (
                "Audience identified",
                r"audience|people|customers|clients|for\b",
            ),
            "launch": ("Rights and rollback included", r"rights.*rollback"),
        }
        label, pattern = cues[step]
        check(label, bool(re.search(pattern, text, re.IGNORECASE | re.DOTALL)))
    if step in ("brand", "creative") and "Visual direction · " in text:
        from .team_site import SPEC, foreground
        match = SPEC.search(text)
        check("Recognised visual specification", bool(match))
        if match:
            check("Palette separates light and dark surfaces",
                  foreground(match[2]) != foreground(match[3]))
            check("Accent differs from both surfaces",
                  len({colour.lower() for colour in match.group(2,3,4)}) == 3)
    for item in active(p, step):
        if (
            item["kind"] != "standard"
            or item["step"] != step
            or item["rule"] == "confirm"
        ):
            continue
        value = item["value"].casefold()
        match item["rule"]:
            case "include":
                passed = value in text.casefold()
            case "exclude":
                passed = value not in text.casefold()
            case "each":
                passed = all(value in line.casefold() for line in lines)
            case "length":
                passed = all(len(line) <= int(value) for line in lines)
        check(item["text"], passed, item["id"])
    return checks


def evidence(p, step):
    """Only traverse the signed versions still current in this project."""
    rows = []
    seen = set()

    def add(ref, title, text, target, kind):
        rows.append(
            {"ref": ref, "title": title, "text": text, "step": target, "kind": kind}
        )

    def visit(key, expected=None):
        if key in seen:
            return
        if key == step:
            inputs = {k: len(p["nodes"][k]["versions"]) for k in STEPS[key][3]}
            sources = {s: len(v) for s, v in p["sources"].items() if SOURCES[s] == key}
        else:
            node = p["nodes"][key]
            if (
                not expected
                or node["state"] != "approved"
                or len(node["versions"]) != expected
            ):
                return
            v = node["versions"][-1]
            if v.get("decision") != "approved" or v["version"] != expected:
                return
            add(
                f"{key}.{expected}",
                f"{STEPS[key][0]} v{expected} · {v['reviewer']}",
                v["text"],
                key,
                "decision",
            )
            inputs, sources = v["inputs"], v["sources"]
        seen.add(key)
        for category, version in sources.items():
            series = p["sources"].get(category, [])
            if not version or version != len(series) or SOURCES.get(category) != key:
                continue
            document = series[-1]
            files = ", ".join(f["name"] for f in document["files"])
            add(
                f"source.{category}.{version}",
                f"{category} v{version} · {files}",
                document["text"],
                key,
                "source",
            )
        for parent, version in inputs.items():
            if parent in STEPS[key][3]:
                visit(parent, version)

    visit(step)
    for item in active(p, step):
        label = f"{item['kind']} #{item['id']} · {STEPS[item['step']][0]} · {item['reviewer']}"
        detail = item["text"]
        if item["rule"] == "confirm":
            detail += " (reviewer confirmation)"
        elif item["rule"]:
            detail += f" ({item['rule']} · {item['value']})"
        add(f"memory.{item['id']}", label, detail, item["step"], "memory")
    node = p["nodes"][step]
    if node["state"] in ("review", "approved", "rejected", "blocked"):
        v = node["versions"][-1]
        label = f"{STEPS[step][0]} v{v['version']} · {node['state']}"
        add(f"work.{step}.{v['version']}", label, v["text"], step, "work")
        if v.get("note"):
            add(
                f"feedback.{step}.{v['version']}",
                f"Review v{v['version']} · {v['reviewer']}",
                v["note"],
                step,
                "feedback",
            )
    return rows


def guidance(p, step):
    if warning := conflict(p, step):
        return warning, step
    node = p["nodes"][step]
    state = node["state"]
    blocked = [k for k in STEPS[step][3] if p["nodes"][k]["state"] != "approved"]
    if blocked:
        return "Resolve the outstanding decision on " + STEPS[blocked[0]][
            0
        ] + " before preparing this work.", blocked[0]
    if state == "rejected":
        return "Address the reviewer’s feedback in a new version. " + node["versions"][
            -1
        ]["note"], step
    if state == "blocked" and step == "qa":
        failure = node["versions"][-1]["qa"]["failures"][0]
        target = (
            "seo"
            if re.search("title|description|metadata", failure, re.IGNORECASE)
            else "build"
        )
        return (
            "Investigate the saved QA finding and retest after correction. " + failure,
            target,
        )
    if state in ("review", "approved"):
        failed = [x for x in node["versions"][-1].get("quality", []) if not x["passed"]]
        if failed:
            return "Check the saved work against this criterion. " + failed[0][
                "label"
            ], step
    if state == "failed":
        return node["error"], step
    if state == "running":
        return "Wait for the current attempt to finish before reviewing.", step
    if state == "approved":
        for key in descendants(step)[1:]:
            if p["nodes"][key]["state"] != "approved":
                return f"Review how this decision informs {STEPS[key][0]}.", key
        return (
            "All dependent work is signed off. Inspect the version history for the decisions.",
            step,
        )
    knowledge = active(p, step)
    if knowledge:
        focus = next(
            (m for m in reversed(knowledge) if m["kind"] == "correction"), knowledge[-1]
        )
        return (
            f"Apply {STEPS[focus['step']][0]} guidance #{focus['id']} before sign-off. {focus['text']}",
            step,
        )
    if step == "cost":
        budget = p["budget"]
        cost = (
            sum(
                budget["estimates"][k] * budget["rates"][v[1]] for k, v in STEPS.items()
            )
            + budget["extras"]
        )
        if budget["fee"] is None:
            return (
                f"Enter the fee before comparing it with the £{cost:,.2f} delivery estimate.",
                "commercial",
            )
        if budget["fee"] < cost:
            return (
                f"Review scope or fee. The planned cost exceeds the fee by £{cost - budget['fee']:,.2f}.",
                "commercial",
            )
    if step in ("brand", "seo") and not p["sources"].get(step):
        return (
            f"No {step.upper() if step == 'seo' else step} research attached. Ask the owner for a source before treating suggestions as verified.",
            "evidence",
        )
    if step == "copy":
        position, seo = (p["nodes"][k]["versions"][-1] for k in ("position", "seo"))
        return (
            f"Align {len(p['pages'])} pages with Positioning v{position['version']} and Search strategy v{seo['version']}. Verify the next action on each page.",
            step,
        )
    return METHOD[step], step


STOP = {
    "the",
    "what",
    "which",
    "does",
    "who",
    "how",
    "is",
    "why",
    "this",
    "that",
    "show",
    "could",
    "would",
    "can",
    "please",
    "and",
    "for",
    "was",
    "are",
    "from",
    "have",
    "any",
    "with",
    "our",
    "about",
    "should",
    "next",
    "more",
    "explain",
    "tell",
    "into",
    "has",
    "did",
    "its",
}


def terms(text):
    return set(re.findall(r"[^\W_]{3,}", text.casefold())) - STOP


def retrieve(rows, question, previous=None):
    """Rank actual passages, retaining context only for an explicit follow-up."""
    words = terms(question)
    prior = set()
    if previous and re.search(
        r"\b(that|those|them|it|more|also|expand|else|these)\b", question, re.IGNORECASE
    ):
        words |= terms(previous["question"])
        prior = {r["ref"] for r in previous["citations"]}
    ranked = []
    for row in rows:
        body = row["text"]
        # Overlap windows to keep matches near a boundary readable.
        passages = [body[i : i + 460] for i in range(0, len(body), 370)] or [""]
        score, excerpt = max(
            ((len(words & terms(piece)), piece) for piece in passages),
            key=lambda pair: pair[0],
        )
        score += len(words & terms(row["title"] + " " + row["kind"]))
        if row["ref"] in prior:
            score += 1
        ranked.append((score, {**row, "text": excerpt}))
    ranked.sort(key=lambda hit: hit[0], reverse=True)
    return ranked


def local_answer(p, step, question, ranked):
    tip, target = guidance(p, step)
    hits = [row for score, row in ranked if score][:4]
    if re.search(
        r"\b(quality|checks?|standards?|criteria|pass|fail)\b", question, re.IGNORECASE
    ):
        node = p["nodes"][step]
        checks = (
            node["versions"][-1].get("quality", [])
            if node["state"] in ("approved", "review", "rejected", "blocked")
            else []
        )
        report = "\n".join(
            ("Pass · " if c["passed"] else "Check · ") + c["label"] for c in checks
        )
        if checks:
            v = node["versions"][-1]
            for m in v.get("review_standards", []):
                done = f"standard:{m['id']}" in v.get("checks", [])
                report += (
                    "\nConfirmed · " if done else "\nReviewer to confirm · "
                ) + m["label"]
        answer = report or "Save a version to run the quality checks."
        hits = [r for _, r in ranked if r["kind"] in ("memory", "work")][:6]
    elif re.search(
        r"\b(blocked|blocking|blocker|next|ready|dependencies|handoff)\b",
        question,
        re.IGNORECASE,
    ):
        answer = f"{STEPS[step][0]} · {p['nodes'][step]['state']}. {tip}"
        hits = [
            r for _, r in ranked if r["kind"] in ("decision", "feedback", "memory")
        ][:5]
    elif hits:
        # Quote the strongest passage verbatim. Keep source authority explicit.
        best = hits[0]
        parts = re.split(r"(?<=[.!?])\s+|\n+", best["text"])
        quote = max(parts, key=lambda part: len(terms(part) & terms(question)))
        authority = {
            "decision": "Approved decision",
            "feedback": "Reviewer feedback",
            "source": "Source excerpt to verify",
            "work": "Saved work",
            "memory": "Approved guidance",
        }[best["kind"]]
        answer = f"{authority} · {best['title']}\n“{quote}”"
    else:
        answer = "No matching evidence in the current brief, signed inputs or guidance. Ask the owner for a source."
    return {
        "answer": answer,
        "citations": hits,
        "recommendation": tip,
        "target": target,
    }


def first_reviews(projects, step):
    """Compare equally sized groups by first human decision, never by draft date."""
    decisions = []
    for project in projects:
        first = next(
            (v for v in project["nodes"][step]["versions"]
             if v.get("decision") in {"approved", "rejected"}),
            None,
        )
        if first:
            decisions.append(first)
    dated = sorted(
        (v for v in decisions if v.get("until")), key=lambda v: v["until"]
    )
    size = min(5, len(dated) // 2)

    def approved(group):
        return sum(v["decision"] == "approved" for v in group)

    # Aggregates only. Exclude an unmatched older record from the paired groups.
    trend = None
    if size >= 3:
        trend = {
            "size": size,
            "earlier": approved(dated[-2 * size:-size]),
            "recent": approved(dated[-size:]),
        }
    return {
        "first_pass": approved(decisions),
        "reviewed": len(decisions),
        "dated": len(dated),
        "trend": trend,
    }


def correction_trace(p, step):
    """Trace recorded context, without assuming that feedback was followed."""
    trails = []
    for item in active(p, step):
        source = item.get("feedback_version")
        if item["kind"] != "correction" or not source:
            continue
        origin = p["nodes"][item["step"]]["versions"][source - 1]
        targets = []
        for key in item["targets"]:
            node = p["nodes"][key]
            versions = node["versions"]
            draft = versions[-1] if versions and node["state"] in {
                "approved", "review", "rejected", "blocked"
            } else None
            linked = draft and item["id"] in draft.get("guidance", [])
            targets.append({
                "step": key,
                "version": draft["version"] if linked else None,
                "state": node["state"] if linked else "waiting",
                "unchanged": bool(linked and key == item["step"]
                                  and draft["text"] == origin["text"]),
            })
        trails.append({
            "id": item["id"], "step": item["step"], "source": source, "targets": targets
        })
    return trails


def review_signals(p, step, rows, projects):
    """Report observable coverage and outcomes. Never infer a probability of success."""
    node = p["nodes"][step]
    versions = node["versions"]
    current = versions[-1] if versions and node["state"] in {
        "approved", "review", "rejected", "blocked"
    } else None
    direct = STEPS[step][3]
    signed = {row["step"] for row in rows if row["kind"] == "decision"}
    inputs = [
        {"step": key, "version": len(p["nodes"][key]["versions"]), "signed": key in signed}
        for key in direct
    ]
    downstream = []
    for key, (title, department, _, deps) in STEPS.items():
        if step not in deps or p["nodes"][key]["state"] == "approved":
            continue
        remaining = [STEPS[k][0] for k in deps if k != step and p["nodes"][k]["state"] != "approved"]
        if key == "build" and p["after"] and not any(
            x["id"] == p["after"] and x["nodes"]["launch"]["state"] == "approved" for x in projects
        ):
            remaining.append("prerequisite release")
        downstream.append({"step":key, "remaining":remaining, "department":department})

    def results(v):
        return {(r["rule"],r["label"]):r["passed"] for r in v.get("quality", [])}

    latest = results(current) if current else {}
    previous = results(versions[-2]) if current and len(versions)>1 else {}
    shared = latest.keys() & previous.keys()
    checks = [
        {"label":label,"passed":latest[key,label],"was":previous[key,label]}
        for key,label in sorted(shared, key=lambda x:x[1])
        if latest[key,label] != previous[key,label]
    ]
    support = [row for row in rows if row["kind"] in {"source","decision","memory"}]
    if any(not x["signed"] for x in inputs):
        basis = "Awaiting signed inputs"
    elif inputs:
        basis = "Direct inputs signed"
    elif not support:
        basis = "No supporting records"
    elif all(row["kind"] == "source" for row in support):
        basis = "Source material only"
    else:
        basis = "Reviewed guidance available"
    return dict(
        basis=basis, inputs=inputs, downstream=downstream, records=[
            {"title":r["title"],"kind":r["kind"],"step":r["step"]} for r in support
        ][:12],
        version=current["version"] if current else None,
        comparable=len(shared), changes=checks,
        corrections=correction_trace(p, step), **first_reviews(projects, step),
    )
