"""Populate an empty workspace's shared Agency Operations with starter projects (no approvals)."""

import os
from datetime import UTC, datetime, timedelta

from . import store, team_api, team_studio
from .access import Principal, as_principal
from .settings import identity_registry
from .team_store import all_of, project

FIXTURES = [
    (
        "Birch & Reed Law",
        "Alex Taylor",
        17,
        ["Home", "About", "Family law", "Employment", "Property", "Fees", "Contact"],
        (
            "A seven-page launch for a legal practice. Explain costs before consultation. "
            "Visitors need to compare services and request a call. Avoid guarantees."
        ),
        6400,
        3300,
        [14, 6, 9, 21, 7],
    ),
    (
        "Eastmere Arts",
        "Nia Webb",
        35,
        ["Home", "Workshops", "Visit", "Contact"],
        "Help families find accessible weekend workshops and plan a visit.",
        3850,
        2540,
        [10, 5, 8, 15, 6],
    ),
    (
        "Moss & Field",
        "Ali Chen",
        38,
        ["Home", "Collections", "Our process", "Trade", "Enquiries"],
        "Create a material-led catalogue for an independent furniture workshop.",
        4200,
        2890,
        [13, 5, 9, 17, 7],
    ),
]

STUDIES = [
    dict(
        style="Editorial",
        typography="Serif",
        photo="tide",
        ink="#152F32",
        paper="#F5F0E4",
        accent="#DEA361",
        headline="Where do I start?",
        positioning="For families facing a legal decision, start with the question they came to ask.",
        voice="Measured and candid. Answer in plain language before explaining the process.",
    ),
    dict(
        style="Modern",
        typography="Sans",
        photo="form",
        ink="#1B2243",
        paper="#EFEEFC",
        accent="#B9AEFF",
        headline="Know the cost upfront.",
        positioning="Explain costs before consultation so visitors can compare services.",
        voice="Direct and precise. Name the fee, the scope and the next step.",
    ),
    dict(
        style="Organic",
        typography="Italic",
        photo="ridge",
        ink="#362427",
        paper="#FFF2EC",
        accent="#E79471",
        headline="We start by listening.",
        positioning="Invite visitors to request a call and describe their situation in their own words.",
        voice="Personal and unhurried. Offer a conversation without promising a result.",
    ),
]


WALKTHROUGH_PROJECT = (
    "Alder & Cove Architecture",
    "Clara Vance",
    24,
    ["Home", "Projects", "Approach", "Fees & stages", "Enquiries"],
    (
        "A five-page studio website for a residential architecture practice. "
        "Explain RIBA work stages and transparent fee ranges before an initial consultation. "
        "Show completed coastal and rural homes, outline the design process, and invite enquiries without promising planning approval."
    ),
    7800,
    4100,
    [16, 7, 11, 24, 8],
)

COPY_ALTERNATIVES = [
    (
        0,
        "Home — Calm, daylight-led residential architecture across coastal and rural sites. Review our RIBA stages and fee ranges before booking an initial consultation.",
    ),
    (
        1,
        "Projects — Completed residential extensions, low-energy new builds, and sensitive renovations documented with brief, site constraints, and build outcomes.",
    ),
    (
        3,
        "Fees & stages — Clear percentage and fixed-stage fees across feasibility, planning, technical design, and site delivery so clients know costs upfront.",
    ),
]


ARCH_STUDIES = [
    dict(
        style="Editorial",
        typography="Serif",
        photo="tide",
        ink="#182B2A",
        paper="#F6F2EA",
        accent="#C8935A",
        headline="Daylight before ornament.",
        positioning="For homeowners planning coastal and rural builds, explain RIBA stages and fees before the first consultation.",
        voice="Calm, architectural and transparent. Ground every decision in site, light and budget.",
    ),
    dict(
        style="Modern",
        typography="Sans",
        photo="form",
        ink="#1B2238",
        paper="#F1F2F7",
        accent="#7D98C8",
        headline="Every stage priced upfront.",
        positioning="Publish clear percentage and fixed-stage fee ranges across feasibility, planning and technical design.",
        voice="Structured and candid. Show constraints, planning context and build outcomes plainly.",
    ),
    dict(
        style="Organic",
        typography="Italic",
        photo="ridge",
        ink="#2F2622",
        paper="#FAF3EC",
        accent="#B87D56",
        headline="Built for the site it sits on.",
        positioning="Document completed extensions, low-energy new builds and sensitive renovations without promising planning approval.",
        voice="Tactile and unhurried. Let material craft and measured case studies lead.",
    ),
]


async def _advance_walkthrough_project(t: str, pid: str):
    """Advance an existing Alder & Cove Architecture project through build, qa, review, and launch."""
    who = Principal(t, "demo-visitor", "admin")
    with as_principal(who):
        for wave in (
            ["scope", "brand"],
            ["cost"],
            ["position", "map"],
            ["creative", "seo"],
            ["copy"],
            ["build"],
            ["qa"],
            ["review"],
        ):
            with store.engine.connect() as c:
                cur = project(c, t, pid)
            if all(cur["nodes"][s]["state"] == "approved" for s in wave):
                continue

            if any(cur["nodes"][s]["state"] in ("pending", "ready", "failed") for s in wave):
                await team_api.run(pid, team_api.Run(revision=cur["revision"]), t=t)

            if "brand" in wave:
                with store.engine.connect() as c:
                    latest = project(c, t, pid)
                if not latest["nodes"]["brand"].get("alternatives"):
                    for concept in ARCH_STUDIES:
                        with store.engine.connect() as c:
                            latest = project(c, t, pid)
                        await team_studio.alternatives(
                            pid,
                            team_studio.Alternative(
                                revision=latest["revision"],
                                step="brand",
                                concept=concept,
                            ),
                            t=t,
                        )

            if "copy" in wave:
                with store.engine.connect() as c:
                    latest = project(c, t, pid)
                if not latest["nodes"]["copy"].get("alternatives"):
                    for page_idx, alt_text in COPY_ALTERNATIVES:
                        with store.engine.connect() as c:
                            latest = project(c, t, pid)
                        await team_studio.alternatives(
                            pid,
                            team_studio.Alternative(
                                revision=latest["revision"],
                                step="copy",
                                page=page_idx,
                                wording=alt_text,
                            ),
                            t=t,
                        )

            for step in wave:
                with store.engine.connect() as c:
                    cur = project(c, t, pid)
                node = cur["nodes"][step]
                if node["state"] != "review":
                    continue
                version_num = len(node["versions"])
                v = node["versions"][-1]
                checks = [f"standard:{m['id']}" for m in v.get("review_standards", [])]
                team_api.review(
                    pid,
                    team_api.Review(
                        revision=cur["revision"],
                        step=step,
                        version=version_num,
                        decision="approve",
                        note="Approved for demonstration showcase.",
                        checks=checks,
                    ),
                    t=t,
                )

        # Generate the final Launch authorisation deliverable so the completed website is ready for review.
        with store.engine.connect() as c:
            cur = project(c, t, pid)
        if cur["nodes"]["launch"]["state"] in ("pending", "ready"):
            await team_api.run(pid, team_api.Run(revision=cur["revision"]), t=t)


async def _seed_walkthrough_project(t: str):
    who = Principal(t, "demo-visitor", "admin")
    name, owner, days, pages, text, fee, cost, hours = WALKTHROUGH_PROJECT
    deadline = datetime.now(UTC).date() + timedelta(days=days)
    with as_principal(who):
        with store.locked(t) as c:
            pid = team_api.create_project(
                c,
                t,
                who,
                name,
                owner,
                pages,
                deadline,
                [("client-brief.txt", text.encode("utf-8"), text)],
            )
            p = project(c, t, pid)
        budget = dict(p["budget"])
        budget.update(
            fee=fee,
            extras=350,
            baseline_cost=cost,
            baseline=dict(zip(sorted(budget["rates"]), hours, strict=True)),
        )
        team_api.budget(
            pid,
            team_api.Budget(**budget, revision=p["revision"]),
            t=t,
        )
    await _advance_walkthrough_project(t, pid)


async def seed_default_team_projects():
    from .access import SHOWCASE_ACTOR, SHOWCASE_TENANT

    if os.getenv("MONOLITH_LOAD_DEFAULT_SOURCE") != "1":
        return

    t = SHOWCASE_TENANT
    with store.engine.connect() as c:
        existing = all_of(c, t, "project")
    existing_names = {p["name"] for p in existing}

    if not existing:
        who = Principal(t, SHOWCASE_ACTOR, "admin")
        with as_principal(who):
            for name, owner, days, pages, text, fee, cost, hours in FIXTURES:
                deadline = datetime.now(UTC).date() + timedelta(days=days)
                with store.locked(t) as c:
                    pid = team_api.create_project(
                        c,
                        t,
                        who,
                        name,
                        owner,
                        pages,
                        deadline,
                        [("client-brief.txt", text.encode("utf-8"), text)],
                    )
                    p = project(c, t, pid)
                budget = dict(p["budget"])
                budget.update(
                    fee=fee,
                    extras=200,
                    baseline_cost=cost,
                    baseline=dict(zip(sorted(budget["rates"]), hours, strict=True)),
                )
                team_api.budget(
                    pid,
                    team_api.Budget(**budget, revision=p["revision"]),
                    t=t,
                )
                if name == "Birch & Reed Law":
                    await team_api.run(
                        pid,
                        team_api.Run(revision=p["revision"] + 1),
                        t=t,
                    )
                    for concept in STUDIES:
                        with store.engine.connect() as c:
                            latest = project(c, t, pid)
                        await team_studio.alternatives(
                            pid,
                            team_studio.Alternative(
                                revision=latest["revision"],
                                step="brand",
                                concept=concept,
                            ),
                            t=t,
                        )

    walkthrough = next((p for p in existing if p["name"] == WALKTHROUGH_PROJECT[0]), None)
    if walkthrough is None:
        await _seed_walkthrough_project(t)
    elif not walkthrough["nodes"]["build"]["versions"]:
        await _advance_walkthrough_project(t, walkthrough["id"])
