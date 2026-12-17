"""Shared agency execution. Remote work never holds a database transaction."""

import asyncio
import base64
import hashlib
import io
import json
import time
import uuid
from datetime import UTC, date, datetime
from typing import Literal
from zipfile import ZIP_DEFLATED, ZipFile

from fastapi import APIRouter, Depends, Form, HTTPException, Response, UploadFile
from pydantic import Field

from . import store, team_site
from . import team_agents as agents
from . import team_intake as intake
from .access import Principal, require_capability, tenant
from .settings import identity_registry
from .team_expertise import active, conflict, quality
from .team_planning import (
    DEPARTMENTS,
    STEPS,
    Budget,
    Capacity,
    Strict,
    commercial,
    defaults,
    schedule,
)
from .team_store import all_of, get, named, now, project, put, record

router = APIRouter(prefix="/api/team")
LEASE = 150


def pool(c, t):
    return get(
        c,
        t,
        "capacity",
        "current",
        {"revision": 0, "people": {"Producer": 6, "Designer": 6}, "review_days": 1},
    )


def approved(p, key):
    return p["nodes"][key]["state"] == "approved"


def editable(p):
    if approved(p, "launch"):
        raise HTTPException(
            409, "Release signed off. Start a new project for additional scope."
        )


def ready(c, t, p, k):
    if (
        k == "build"
        and p["after"]
        and not approved(project(c, t, p["after"]), "launch")
    ):
        return False
    return all(approved(p, d) for d in STEPS[k][3])


def writers(who):
    """Only operators within this tenant can own production work."""
    if who.role in ("demo", "guest"):
        return [who.actor]
    return sorted(
        member.actor
        for row in identity_registry().values()
        if (member := Principal(*row)).tenant == who.tenant
        and not member.legacy
        and "sources:write" in member.permissions
    )


@router.get("")
def workspace(t: str = Depends(tenant)):
    who = named()
    with store.engine.connect() as c:
        projects = all_of(c, t, "project")
        capacity = pool(c, t)
        stamp = datetime.now(UTC)
        for p in projects:
            p["commercial"] = commercial(p, stamp)
            for k, n in p["nodes"].items():
                n["ready"] = ready(c, t, p, k)
                n["expired"] = n.get("lease", float("inf")) < time.time()
                n.pop("claim", None)
    return {
        "identity": who.public(),
        "writers": writers(who),
        "tenant": t,
        "projects": projects,
        "capacity": capacity,
        "schedule": schedule(projects, capacity, stamp.date()),
        "steps": STEPS,
        "ai": who.role == "admin" and agents.model_available(),
    }


@router.get("/scenario")
def scenario(
    review_days: int,
    t: str = Depends(tenant),
    member: int | None = None,
    hours: int | None = None,
    revision: int | None = None,
):
    """Test a review window and optionally one existing pool member, without writes."""
    named()
    if not 0 <= review_days <= 30:
        raise HTTPException(422, "Choose a review window of 0–30 weekdays.")
    with store.engine.connect() as c:
        projects = all_of(c, t, "project")
        capacity = pool(c, t)
    today = datetime.now(UTC).date()
    people = dict(capacity["people"])
    simulate = member is not None or hours is not None
    if simulate:
        if member is None or not 0 <= member < len(people) or hours is None or not 1 <= hours <= 12:
            raise HTTPException(422, "Choose an existing contributor and 1–12 hours per day.")
        if revision != capacity["revision"]:
            raise HTTPException(409, "Capacity changed. Refresh the schedule before testing.")
        # Indices refer to the versioned pool order. No names in the request URL.
        people[list(people)[member]] = hours
    trial = schedule(projects, {"people": people, "review_days": review_days}, today)
    plans = trial["plans"]
    return {
        **({"schedule": trial} if simulate else {}),
        "capacity": capacity["revision"],
        "projects": {
            p["id"]: {
                "revision": p["revision"],
                "eta": plans[p["id"]]["eta"],
                "late": plans[p["id"]]["late"],
            }
            for p in projects
        },
    }


@router.post("/projects")
def create(
    files: list[UploadFile],
    name: str = Form(max_length=100),
    owner: str = Form(max_length=100),
    pages: str = Form(max_length=1200),
    deadline: date = Form(),  # noqa: B008
    after: str = Form(""),
    t: str = Depends(tenant),
):
    who = named()
    labels = [x.strip() for x in pages.split(",")]
    if (
        not name.strip()
        or not owner.strip()
        or len(labels) > 20
        or len(set(labels)) != len(labels)
        or any(not x or len(x) > 80 for x in labels)
        or any(not x.isprintable() for x in [name, owner, *labels])
    ):
        raise HTTPException(
            422, "Provide a client, owner and up to 20 unique short page names."
        )
    items = intake.collect(files)
    with store.locked(t) as c:
        if after:
            project(c, t, after)
        return {
            "id": create_project(c, t, who, name, owner, labels, deadline, items, after)
        }


def create_project(c, t, who, name, owner, labels, deadline, items, after=""):
    pid = uuid.uuid4().hex
    p = {
        "id": pid,
        "name": name.strip(),
        "owner": owner.strip(),
        "deadline": deadline.isoformat(),
        "after": after,
        "pages": labels,
        "revision": 0,
        "history": [],
        "sources": {},
        "time": [],
        "budget": defaults(len(labels)),
        "nodes": {
            k: {"state": "pending", "versions": [], "attempts": 0} for k in STEPS
        },
    }
    intake.save(c, t, p, "brief", items)
    record(c, t, p, "Intake", f"{len(items)} documents · {who.actor}")
    return pid


def finish(v, result, note=""):
    v.update(decision=result, until=now(), reviewer=named().actor, note=note)


def invalidate(p, root, include=True):
    """Walk the topologically ordered graph once. In-flight claims become stale."""
    affected = {root}
    for k, (_, _, _, deps) in STEPS.items():
        if affected.intersection(deps):
            affected.add(k)
        if k not in affected or (k == root and not include):
            continue
        node = p["nodes"][k]
        if node["state"] == "review":
            finish(node["versions"][-1], "superseded")
        node.update(state="pending", claim=None, error="")
        node.pop("lease", None)
    return ", ".join(sorted(affected))


@router.post("/projects/{pid}/sources")
def sources(
    pid: str,
    files: list[UploadFile],
    category: str = Form(),
    revision: int = Form(),
    t: str = Depends(tenant),
):
    named()
    if category not in intake.SOURCES:
        raise HTTPException(422, "Unknown material type")
    items = intake.collect(files)
    with store.locked(t) as c:
        p = project(c, t, pid, revision)
        editable(p)
        intake.save(c, t, p, category, items)
        record(
            c,
            t,
            p,
            "Source revised",
            category + " → " + invalidate(p, intake.SOURCES[category]),
        )


@router.get("/projects/{pid}/files/{key}")
def download(pid: str, key: str, t: str = Depends(tenant)):
    named()
    with store.engine.connect() as c:
        item = get(c, t, "file", key)
        if not item or item["project"] != pid:
            raise HTTPException(404, "File unavailable")
        return Response(
            base64.b64decode(item["data"]),
            media_type="application/octet-stream",
            headers={
                "Content-Disposition": "attachment",
                "X-Content-Type-Options": "nosniff",
            },
        )


def site_digest(documents):
    return hashlib.sha256(json.dumps(documents, sort_keys=True).encode()).hexdigest()


def saved_site(c, t, p):
    build = p["nodes"]["build"]
    if build["state"] not in ("review", "approved"):
        raise HTTPException(409, "Produce a current build first.")
    artifact = build["versions"][-1]
    documents = get(c, t, "site", p["id"] + "/" + str(artifact["version"]))
    if not documents or site_digest(documents) != artifact.get("sha256"):
        raise HTTPException(
            409, "The saved build is unavailable. Rebuild before release."
        )
    return documents


@router.get("/demo/site")
def sample_site(
    style: Literal["Editorial", "Modern", "Organic"],
    response: Response,
    t: str = Depends(tenant),
):
    if named().role != "demo":
        raise HTTPException(
            403, "The practice site is only available in the team demo."
        )
    response.headers["Cache-Control"] = "no-store"
    return {"documents": team_site.study(style), "sha256": None}


@router.get("/projects/{pid}/site")
def package(
    pid: str,
    revision: int,
    response: Response,
    preview: bool = False,
    t: str = Depends(tenant),
):
    named()
    with store.engine.connect() as c:
        p = project(c, t, pid, revision)
        documents = saved_site(c, t, p)
        if preview:
            response.headers["Cache-Control"] = "no-store"
            return {
                "documents": documents,
                "sha256": p["nodes"]["build"]["versions"][-1]["sha256"],
            }
    data = io.BytesIO()
    with ZipFile(data, "w", ZIP_DEFLATED) as z:
        for path, html in documents.items():
            z.writestr(path, html)
    return Response(
        data.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": "attachment"},
    )


class Assignment(Strict):
    revision: int
    step: str
    assignee: str


@router.post("/projects/{pid}/assign")
def assign(pid: str, req: Assignment, t: str = Depends(tenant)):
    who = named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        node = p["nodes"].get(req.step)
        if not node or node["state"] in ("running", "approved"):
            raise HTTPException(409, "Select an open deliverable.")
        if req.assignee and req.assignee not in writers(who):
            raise HTTPException(422, "Select a current workspace contributor.")
        if who.role != "admin" and (
            req.assignee not in ("", who.actor)
            or node.get("assignee") not in (None, "", who.actor)
        ):
            raise HTTPException(403, "Ask an administrator to reassign this work.")
        node["assignee"] = req.assignee
        record(
            c,
            t,
            p,
            "Assignment",
            STEPS[req.step][0] + " · " + (req.assignee or "Unassigned"),
        )


class CreativeBrief(Strict):
    tone: Literal["Direct", "Reassuring", "Editorial", "Playful"]
    latitude: Literal["Conservative", "Balanced", "Exploratory"]
    include: str = Field(default="", max_length=100)
    exclude: str = Field(default="", max_length=100)
    max_words: int = Field(ge=10, le=1000)


def creative_checks(step, text, brief):
    pages = step in ("copy", "seo")
    sections = text.splitlines() if pages else [text]
    limit = brief["max_words"]
    checks = [
        {
            "rule": "brief",
            "label": f"Up to {limit} words " + ("per page" if pages else "in the draft"),
            "passed": all(len(line.split()) <= limit for line in sections),
        }
    ]
    for key, label in (("include", "Include"), ("exclude", "Avoid")):
        phrase = brief[key]
        if phrase:
            present = phrase.casefold() in text.casefold()
            checks.append({
                "rule": "brief", "label": f"{label} “{phrase}”",
                "passed": present if key == "include" else not present,
            })
    return checks


class Run(Strict):
    creative_brief: CreativeBrief | None = None
    step: str = ""
    revision: int
    provider: Literal["local", "agent"] = "local"
    retry: str = ""


def version(p, k, text, provider, report=None, brief=None):
    node = p["nodes"][k]
    versions = node["versions"]
    if versions and provider in ("editor", "guidance review"):
        brief = versions[-1].get("creative_brief")
    versions.append(
        {
            "text": text,
            "version": len(versions) + 1,
            "provider": provider,
            "at": now(),
            "actor": named().actor,
            "qa": report,
            "guidance": [item["id"] for item in active(p, k)],
            "quality": quality(p, k, text, report),
            "review_standards": [
                {"id": m["id"], "label": m["text"]}
                for m in active(p, k)
                if m["step"] == k and m["rule"] == "confirm"
            ],
            "inputs": {d: len(p["nodes"][d]["versions"]) for d in STEPS[k][3]},
            "sources": {
                d: len(s) for d, s in p["sources"].items() if intake.SOURCES[d] == k
            },
        }
    )
    if brief:
        versions[-1]["creative_brief"] = brief
        versions[-1]["quality"].extend(creative_checks(k, text, brief))
    node.update(
        state="blocked" if report and report["failures"] else "review", error=""
    )
    if node["state"] == "blocked":
        finish(versions[-1], "QA failed")


@router.post("/projects/{pid}/run")
async def run(pid: str, req: Run, t: str = Depends(tenant)):
    named()
    if req.step and req.retry:
        raise HTTPException(422, "Choose one ready step or a retry.")
    brief = req.creative_brief.model_dump() if req.creative_brief else None
    if brief:
        if req.provider != "agent" or (req.step or req.retry) not in ("brand", "creative", "seo", "copy"):
            raise HTTPException(422, "Choose a single creative model draft.")
        if brief["exclude"] and brief["exclude"].casefold() in brief["include"].casefold():
            raise HTTPException(422, "Required wording contains the excluded phrase.")
        if any(len(brief[k].splitlines()) > 1 for k in ("include", "exclude")):
            raise HTTPException(422, "Use a single line for each phrase.")
    if req.provider == "agent":
        from .live_receipts import RunBudget
        from .inference import allocation
        from .portable_investigation import InvestigationError

        require_capability("models:run")
        try:
            limits = RunBudget.from_env()
            maximum = min(limits.per_call_max_output_tokens, limits.max_output_tokens)
        except InvestigationError:
            raise HTTPException(409, "Check model limits before starting a draft.") from None
        if not agents.model_available():
            raise HTTPException(409, "Operator has disabled provider drafts.")
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        jobs = {}
        for k, node in p["nodes"].items():
            if req.step and k != req.step:
                continue
            expired = node["state"] == "running" and node["lease"] < time.time()
            if req.retry:
                if k != req.retry or (
                    node["state"] not in ("failed", "blocked", "rejected")
                    and not expired
                ):
                    continue
            elif node["state"] != "pending":
                continue
            if not ready(c, t, p, k):
                continue
            if req.provider == "agent" and (warning := conflict(p, k, brief)):
                raise HTTPException(409, warning)
            claim = uuid.uuid4().hex
            jobs[k] = claim
            node.update(
                state="running",
                claim=claim,
                lease=time.time() + LEASE,
                attempts=node["attempts"] + 1,
                error="",
            )
        if not jobs:
            raise HTTPException(
                409, "No ready work. Review dependencies or retry a failed step."
            )
        record(c, t, p, "Run started", req.provider + " · " + ", ".join(jobs))
        if "qa" in jobs:
            p["_documents"] = saved_site(c, t, p)

    async def execute(k, claim):
        provider = (
            agents.AgentProvider()
            if req.provider == "agent"
            else agents.LocalProvider()
        )
        try:
            if k == "build":
                p["_documents"] = agents.site(p)
            if brief:
                provider.creative_brief = brief
            text, report = await agents.generate(p, k, provider)
            error = ""
        except Exception:  # noqa: BLE001 - prevent provider data escaping into the run log.
            error = (
                "Check Node, Chromium and the QA runner. Retry the check."
                if k == "qa"
                else "Generation failed. Check source format and provider configuration, then retry."
            )
        with store.locked(t) as c:
            latest = project(c, t, pid)
            node = latest["nodes"][k]
            if node.get("claim") != claim:
                return
            node.pop("claim")
            node.pop("lease")
            if error:
                node.update(state="failed", error=error)
            else:
                version(
                    latest,
                    k,
                    text,
                    req.provider if k in agents.INSTRUCTIONS else "system",
                    report,
                    brief,
                )
                if k in ("build", "qa"):
                    artifact = node["versions"][-1]
                    artifact["sha256"] = site_digest(p["_documents"])
                    if k == "build":
                        put(
                            c,
                            t,
                            "site",
                            pid + "/" + str(artifact["version"]),
                            p["_documents"],
                        )
                    artifact["text"] += "\nSite SHA-256 · " + artifact["sha256"]
            record(c, t, latest, node["state"], f"{k} · attempt {node['attempts']}")

    from contextlib import nullcontext

    batch = nullcontext()
    if req.provider == "agent":
        count = sum(k in agents.INSTRUCTIONS for k in jobs)
        # Each ready draft has its own one-turn budget. Hold the full batch
        # on its first outbound request, before any parallel job leaves.
        batch = allocation("draft", count, maximum, count * maximum)
    with batch:
        await asyncio.gather(*(execute(k, claim) for k, claim in jobs.items()))
    return {"steps": list(jobs)}


class Review(Strict):
    revision: int
    step: str
    version: int
    decision: Literal["approve", "reject"]
    note: str = Field(default="", max_length=1000)
    checks: list[str] = Field(default_factory=list)


@router.post("/projects/{pid}/review")
def review(pid: str, req: Review, t: str = Depends(tenant)):
    named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        node = p["nodes"].get(req.step)
        if (
            not node
            or node["state"] != "review"
            or len(node["versions"]) != req.version
        ):
            raise HTTPException(409, "Review the current draft version.")
        v = node["versions"][-1]
        if req.decision == "approve":
            if any(row["rule"] and not row["passed"] for row in v.get("quality", [])):
                raise HTTPException(
                    409, "Resolve the failed specialist standards before approval."
                )
            if req.step == "launch":
                documents = saved_site(c, t, p)
                if site_digest(documents) != p["nodes"]["qa"]["versions"][-1]["sha256"]:
                    raise HTTPException(
                        409, "The approved QA report belongs to a different build."
                    )
            required = {f"standard:{m['id']}" for m in v.get("review_standards", [])}
            if not required.issubset(req.checks):
                raise HTTPException(
                    422, "Confirm all specialist standards for this saved version."
                )
            if req.step == "launch" and set(req.checks) - required != {
                "client",
                "rights",
                "technical",
            }:
                raise HTTPException(422, "Complete all release checks.")
            node["state"] = "approved"
            v["checks"] = req.checks
        else:
            if not req.note:
                raise HTTPException(422, "Give the reviewer’s reason.")
            node["state"] = "rejected"
        finish(v, node["state"], req.note)
        record(c, t, p, node["state"], f"{req.step} v{req.version} · {req.note}")


class Edit(Strict):
    revision: int
    step: str
    text: str = Field(min_length=1, max_length=16000)


@router.post("/projects/{pid}/edit")
def edit(pid: str, req: Edit, t: str = Depends(tenant)):
    named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        key = req.step
        if key not in (*agents.INSTRUCTIONS, "review") or p["nodes"][key][
            "state"
        ] not in ("review", "approved", "rejected"):
            raise HTTPException(409, "Only current text drafts can be edited.")
        try:
            text = agents.validate(p, key, req.text)
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from None
        affected = invalidate(p, key)
        version(p, key, text, "editor")
        record(
            c,
            t,
            p,
            "Edited",
            f"{key} v{len(p['nodes'][key]['versions'])} · affected {affected}",
        )


@router.post("/capacity")
def update_capacity(req: Capacity, t: str = Depends(tenant)):
    named()
    if any(
        not k.strip() or len(k) > 60 or not 1 <= v <= 12 for k, v in req.people.items()
    ):
        raise HTTPException(
            422, "Provide a name and 1–12 hours per day for each person."
        )
    with store.locked(t) as c:
        if pool(c, t)["revision"] != req.revision:
            raise HTTPException(409, "Capacity changed. Review the new schedule.")
        put(
            c,
            t,
            "capacity",
            "current",
            {**req.model_dump(), "revision": req.revision + 1},
        )
        store.log(c, t, "Team capacity", f"Revision {req.revision + 1}")


@router.post("/projects/{pid}/budget")
def budget(pid: str, req: Budget, t: str = Depends(tenant)):
    named()
    if (
        set(req.rates) != set(DEPARTMENTS)
        or set(req.estimates) != set(STEPS)
        or not set(req.baseline) <= set(DEPARTMENTS)
        or any(
            not 0 <= v <= 10000 for v in [*req.rates.values(), *req.baseline.values()]
        )
        or any(not 1 <= v <= 500 for v in req.estimates.values())
    ):
        raise HTTPException(
            422, "Check department rates, baseline and active task hours."
        )
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        new = req.model_dump(exclude={"revision"})
        if p["time"] and any(
            new[k] != p["budget"].get(k)
            for k in ("rates", "baseline", "reference", "baseline_cost")
        ):
            raise HTTPException(
                409,
                "Rates and comparison evidence are locked after the first time entry.",
            )
        if new == p["budget"]:
            return
        cost_change = any(
            p["budget"][k] != new[k] for k in ("fee", "extras", "rates", "estimates")
        )
        p.setdefault("budgets", []).append(p["budget"])
        p["budget"] = new
        record(
            c,
            t,
            p,
            "Estimate revised",
            invalidate(p, "cost") if cost_change else "Comparison evidence only",
        )


class TimeEntry(Strict):
    revision: int
    department: str
    hours: float = Field(gt=0, le=24, multiple_of=0.01)
    evidence: str = Field(min_length=1, max_length=250)


@router.post("/projects/{pid}/hours")
def hours(pid: str, req: TimeEntry, t: str = Depends(tenant)):
    who = named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        if p.get("closed") or req.department not in DEPARTMENTS:
            raise HTTPException(409, "Select an active department.")
        p["time"].append(dict(**req.model_dump(), actor=who.actor, at=now()))
        record(c, t, p, "Active effort", f"{req.department} · {req.hours}h")


class Close(Strict):
    revision: int
    revenue: float = Field(ge=0, le=1e9)
    extras: float = Field(ge=0, le=1e8)
    evidence: str = Field(min_length=1, max_length=250)


@router.post("/projects/{pid}/close")
def close(pid: str, req: Close, t: str = Depends(tenant)):
    who = named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        if not approved(p, "launch") or not p["time"] or p.get("closed"):
            raise HTTPException(
                409, "Reconcile time and approve launch before closing the ledger."
            )
        p["closed"] = dict(**req.model_dump(), actor=who.actor, at=now())
        record(c, t, p, "Actuals reconciled")
