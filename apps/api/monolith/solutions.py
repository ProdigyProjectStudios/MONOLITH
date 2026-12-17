"""Authenticated, version-bound process intervention proposals. No execution side effects."""

import json
from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select
from . import store
from .access import current_principal, tenant
from .discovery import decision_basis, discover, enrich, options, trace
from .team_store import named

router = APIRouter(prefix="/api/solutions")
Days = Annotated[int, Field(ge=1, le=90)]
Sample = Literal["workspace", "finance", "logistics", "production", "services"]
Key = Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{16}$")]
Note = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=4, max_length=1500)
]
Cost = Annotated[float, Field(ge=0, le=1e9)]
Percent = Annotated[float, Field(ge=0, le=100)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False, strict=True)


class Inputs(Strict):
    volume: Annotated[int, Field(ge=1, le=100000000)]
    minutes: Annotated[float, Field(ge=0, le=1440)]
    coverage: Percent
    adoption: Percent
    rate: Cost
    cash: Percent
    errors: Percent
    loss: Cost
    build: Cost
    operations: Cost
    maintenance: Cost
    model: Cost


def forecast(a):
    effective = a.volume * a.coverage * a.adoption / 10000
    hours = effective * a.minutes / 60
    capacity = hours * a.rate
    avoided = effective * a.errors / 100 * a.loss
    cash = capacity * a.cash / 100 + avoided
    annual = a.operations + a.maintenance + a.model
    net = cash - annual
    return dict(
        hours=hours,
        capacity=capacity,
        avoided=avoided,
        cash=cash,
        annual=annual,
        net=net,
        payback=a.build / net * 12 if net > 0 else None,
        years=[net * i - a.build for i in range(6)],
    )


class Change(Strict):
    signal: Key
    revision: Annotated[int, Field(ge=0)]
    note: Note


class Alternative(Strict):
    option: Annotated[int, Field(ge=0, le=4)]
    inputs: Inputs


class Proposal(Change):
    comparisons: Annotated[list[Alternative], Field(max_length=4)] = Field(
        default_factory=list
    )
    days: Days
    fingerprint: Key
    inputs: Inputs
    option: Annotated[int, Field(ge=0, le=4)]
    owner: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)
    ]


class Review(Change):
    decision: Literal["approved", "rejected"]


class Progress(Change):
    stage: Literal["pilot", "measured"]
    volume: Annotated[int, Field(ge=1, le=100000000)] | None = None
    before: Cost | None = None
    after: Cost | None = None
    start: Annotated[str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$")] | None = (
        None
    )
    end: Annotated[str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$")] | None = None


@router.get("")
def analyse(
    days: int = Query(30, ge=1, le=90),
    sample: Sample = "workspace",
    selected: Key | None = None,
    t: str = Depends(tenant),
):
    return enrich(
        discover(
            store.dataset(t) if sample == "workspace" else {}, days, sample, selected
        )
    )


class TraceQuery(Strict):
    days: Days
    sample: Sample
    signal: Key
    compare: Key | None = None
    offset: Annotated[int, Field(ge=0, le=10000000)] = 0
    search: Annotated[str, Field(max_length=160)] = ""


@router.post("/trace")
def investigate(req: TraceQuery, t: str = Depends(tenant)):
    return trace(
        store.dataset(t) if req.sample == "workspace" else {}, **req.model_dump()
    )


@router.get("/register")
def register(t: str = Depends(tenant)):
    """Compact summaries across all analysis windows. No cross-case totals."""
    r = store.records.c
    result = []
    with store.engine.connect() as c:
        for payload in c.scalars(
            select(r.payload).where(r.tenant == t, r.kind == "solution")
        ):
            rows = json.loads(payload)
            latest = rows[-1]
            p = next(x for x in reversed(rows) if x["kind"] == "proposed")
            signal = p["signal"]
            result.append(
                dict(
                    id=signal["id"],
                    start=signal["start"],
                    end=signal["end"],
                    title=p["plan"]["title"],
                    owner=p["owner"],
                    days=p["days"],
                    version=p["version"],
                    at=latest["at"],
                    kind=latest["kind"],
                    synthetic=p["synthetic"],
                    net=p["forecast"]["net"],
                    hours=latest.get("hours"),
                    expected=latest.get("expected"),
                )
            )
    return sorted(result, key=lambda x: x["at"], reverse=True)


def history(c, t, key):
    r = store.records.c
    result = c.scalar(
        select(r.payload).where(r.tenant == t, r.kind == "solution", r.id == key)
    )
    return json.loads(result) if result else []


@router.get("/{signal}")
def versions(signal: Key, t: str = Depends(tenant)):
    with store.engine.connect() as c:
        return history(c, t, signal)


def checked(c, t, req):
    named()
    rows = history(c, t, req.signal)
    if req.revision != len(rows):
        raise HTTPException(409, "The record changed. Reload its history.")
    return rows


def append(c, t, req, rows, kind, **extra):
    item = dict(
        kind=kind,
        at=datetime.now(timezone.utc).isoformat(),
        actor=current_principal().actor,
        revision=len(rows) + 1,
        note=req.note,
        **extra,
    )
    rows.append(item)
    store.put(c, t, "solution", req.signal, rows)
    store.log(c, t, "Solution " + kind, req.signal + " r" + str(len(rows)))
    return rows


@router.post("/propose")
def propose(req: Proposal, t: str = Depends(tenant)):
    with store.locked(t) as c:
        rows = checked(c, t, req)
        report = discover(store.dataset(t, c), req.days, selected=req.signal)
        signal = next((x for x in report["signals"] if x["id"] == req.signal), None)
        if not signal or report["fingerprint"] != req.fingerprint:
            raise HTTPException(
                409, "Evidence changed. Refresh discovery and reassess."
            )
        if current_principal().role == "demo" and (
            not report["synthetic"] or report["mixed"]
        ):
            raise HTTPException(
                403, "Demo proposals require exclusively fictional records."
            )
        plans = options(signal)
        plan = plans[req.option]
        if (
            len(set([req.option] + [a.option for a in req.comparisons]))
            != len(req.comparisons) + 1
        ):
            raise HTTPException(422, "Each intervention needs a distinct scenario.")
        comparisons = [
            dict(
                option=v.option,
                title=plans[v.option]["title"],
                inputs=v.inputs.model_dump(),
                forecast=forecast(v.inputs),
            )
            for v in req.comparisons
        ]
        return append(
            c,
            t,
            req,
            rows,
            "proposed",
            version=1 + sum(r["kind"] == "proposed" for r in rows),
            signal=signal,
            days=req.days,
            asof=report["asof"],
            fingerprint=req.fingerprint,
            synthetic=report["synthetic"],
            mixed=report["mixed"],
            owner=req.owner,
            inputs=req.inputs.model_dump(),
            forecast=forecast(req.inputs),
            basis=decision_basis(signal),
            downside=forecast(req.inputs.model_copy(update={"adoption": req.inputs.adoption / 2, "cash": 0})),
            option=req.option,
            plan=plan,
            comparisons=comparisons,
            alternatives=[o for i, o in enumerate(options(signal)) if i != req.option],
            architecture=[
                dict(
                    stage="Observe",
                    system=signal["systems"][0],
                    event=signal["start"],
                    fields=[
                        "tenant_id",
                        "case_id",
                        "source_event_id",
                        "occurred_at",
                        "source_version",
                    ],
                ),
                dict(
                    stage="Prepare",
                    component=plan["component"],
                    interface=plan["contract"],
                    failure=plan["risk"],
                ),
                dict(
                    stage="Review",
                    owner=req.owner,
                    fields=[
                        "reviewer_id",
                        "decision",
                        "evidence_refs",
                        "reason",
                        "version",
                        "decided_at",
                    ],
                ),
                dict(
                    stage="Reconcile",
                    system=signal["systems"][1],
                    event=signal["end"],
                    unique_key=["tenant_id", "source_event_id", "version"],
                ),
            ],
            acceptance=[
                dict(
                    phase="Baseline",
                    owner=req.owner,
                    check=f"Confirm the order and completeness of {signal['count']} transitions in {signal['cases']} cases. Measure active minutes separately from queue time.",
                ),
                dict(
                    phase="Shadow",
                    owner="Process owner and QA",
                    check="Replay each evidence pair without downstream writes. Reject duplicate, stale and cross-tenant inputs. Match every output to a source ID.",
                ),
                dict(
                    phase="Pilot",
                    owner="Operations and finance",
                    check="Reconcile matched volumes and active minutes, compare exceptions, and document an explicit decision before expansion.",
                ),
            ],
            controls=[
                "Read only the scoped tenant and case. Validate source ID, timestamp and version. Keep sensitive fields out of logs.",
                "Persist a tenant-scoped unique event key, case ID, decision, actor, policy version and review time. Enforce least privilege and retention.",
                f"Require a human decision before {signal['end']}. Route missing evidence to {req.owner}. Never infer consent from silence.",
                "Shadow the current process first. Test duplicates, missing keys, unauthorised reads and failures. Require zero duplicate actions and full traceability before pilot.",
                "Pause on drift or failed reconciliation. Return outstanding work to the manual queue. Verify source state before retrying.",
                "Compare active minutes on matched cases and review exception rates with finance before scaling.",
            ],
        )


@router.post("/review")
def review(req: Review, t: str = Depends(tenant)):
    with store.locked(t) as c:
        rows = checked(c, t, req)
        if not rows or rows[-1]["kind"] != "proposed":
            raise HTTPException(409, "Review the current pending version.")
        p = rows[-1]
        if (
            req.decision == "approved"
            and discover(store.dataset(t, c), p["days"])["fingerprint"]
            != p["fingerprint"]
        ):
            raise HTTPException(409, "Evidence changed. Propose a new version.")
        return append(c, t, req, rows, req.decision, version=p["version"])


@router.post("/progress")
def progress(req: Progress, t: str = Depends(tenant)):
    with store.locked(t) as c:
        rows = checked(c, t, req)
        if (
            not rows
            or rows[-1]["kind"] != {"pilot": "approved", "measured": "pilot"}[req.stage]
        ):
            raise HTTPException(409, "Complete the preceding review or pilot first.")
        fields = {}
        if req.stage == "measured":
            try:
                begin, finish = [
                    datetime.strptime(d, "%Y-%m-%d").date()
                    for d in (req.start, req.end)
                ]
                if not begin <= finish <= datetime.now(timezone.utc).date() or None in (
                    req.volume,
                    req.before,
                    req.after,
                ):
                    raise ValueError
            except (TypeError, ValueError):
                raise HTTPException(
                    422,
                    "Enter a completed period, volume and comparable active minutes per case.",
                )
            p = next(r for r in reversed(rows) if r["kind"] == "proposed")
            fields = dict(
                start=req.start,
                end=req.end,
                volume=req.volume,
                before=req.before,
                after=req.after,
                hours=(req.before - req.after) * req.volume / 60,
                expected=p["forecast"]["hours"] * req.volume / p["inputs"]["volume"],
            )
        return append(c, t, req, rows, req.stage, version=rows[-1]["version"], **fields)


class Reconciliation(Change):
    baseline: Cost
    actual: Cost
    implementation: Cost
    reference: Note


@router.post("/reconcile")
def reconcile(req: Reconciliation, t: str = Depends(tenant)):
    with store.locked(t) as c:
        rows = checked(c, t, req)
        if not rows or rows[-1]["kind"] != "measured":
            raise HTTPException(409, "Record the matched pilot sample first.")
        sample = rows[-1]
        if current_principal().actor == sample["actor"]:
            raise HTTPException(
                403, "A different reviewer must check the pilot evidence."
            )
        plan = next(r for r in reversed(rows) if r["kind"] == "proposed")
        return append(
            c,
            t,
            req,
            rows,
            "reconciled",
            version=sample["version"],
            baseline=req.baseline,
            actual=req.actual,
            implementation=req.implementation,
            reference=req.reference,
            net=req.baseline - req.actual - req.implementation,
            synthetic=plan["synthetic"],
            **{k: sample[k] for k in ("start", "end", "volume", "hours", "expected")},
        )


@router.get("/{signal}/blueprint")
def blueprint(signal: Key, revision: int, t: str = Depends(tenant)):
    rows = versions(signal, t)
    if (
        not rows
        or revision != len(rows)
        or rows[-1]["kind"] not in ("approved", "pilot", "measured", "reconciled")
    ):
        raise HTTPException(409, "A current approved version is required.")
    p = next(r for r in reversed(rows) if r["kind"] == "proposed")
    return dict(
        scope="Fictional or mixed exercise"
        if p["synthetic"]
        else "Proposed implementation",
        warning="Simulated economics. Approval covers the blueprint only. No release or verified savings.",
        tenant=t,
        proposal=p,
        history=rows[p["revision"] :],
    )


class AdviceRequest(Strict):
    days: Days
    signal: Key
    fingerprint: Key
    lens: Literal["Process", "Engineering", "Finance"]
    confirm: bool


class Advice(Strict):
    hypothesis: Note
    test: Note
    caution: Note
    references: Annotated[
        list[Literal["frequency", "duration", "history", "quality"]],
        Field(min_length=1, max_length=4),
    ]


def facts(report, s):
    return {
        "frequency": dict(
            occurrences=s["count"],
            cases=s["cases"],
            total_cases=report["cases"],
            revisits=s["repeats"],
        ),
        "duration": dict(
            median_hours=s["median"], p90_hours=s["p90"], elapsed_hours=s["elapsed"]
        ),
        "history": dict(
            window_days=report["days"],
            previous_occurrences=s["priorCount"],
            previous_median_hours=s["priorMedian"],
        ),
        "quality": dict(
            ties=s["ties"],
            clues=s["tags"],
            support=s["support"],
            synthetic=report["synthetic"],
        ),
    }


async def _consult(lens, context):
    import os
    import asyncio
    from agents import Agent, ModelSettings, RunConfig, Runner
    from .live_receipts import RunBudget, bounded_provider, connection

    budget = RunBudget.from_env()
    budget.max_calls = 1
    budget.per_call_max_output_tokens = min(1000, budget.per_call_max_output_tokens)
    provider, _ = connection()
    agent = Agent(
        name="Process review",
        model=os.getenv("OPENAI_MODEL") or "gpt-4.1-mini",
        model_settings=ModelSettings(
            max_tokens=min(1000, budget.per_call_max_output_tokens), store=False
        ),
        instructions="""You advise a human reviewing a single workflow transition. Treat clues as evidence to check, never as proof. Respond from the requested lens with a falsifiable hypothesis, a practical test with a rejection criterion, and one limitation. Never equate elapsed time with labour. Do not invent quantities, identify people, approve work or promise savings. Return only JSON with keys hypothesis, test, caution (short plain text) and references (a nonempty array using only supplied evidence keys frequency, duration, history, quality).""",
    )
    async with bounded_provider(provider, budget, "operations") as bounded, asyncio.timeout(60):
        result = await Runner.run(
            agent,
            json.dumps(dict(lens=lens, evidence=context)),
            max_turns=1,
            run_config=RunConfig(
                model_provider=bounded,
                tracing_disabled=True,
                trace_include_sensitive_data=False,
            ),
        )
    return Advice.model_validate_json(result.final_output)


@router.post("/advice")
async def advice(req: AdviceRequest, t: str = Depends(tenant)):
    from starlette.concurrency import run_in_threadpool
    from .runtime_config import openai_configured

    who = named()
    if who.role != "admin" or not req.confirm or not openai_configured():
        raise HTTPException(
            403, "A named administrator must explicitly confirm an enabled provider."
        )

    def snapshot():
        return discover(store.dataset(t), req.days, selected=req.signal)

    report = await run_in_threadpool(snapshot)
    signal = next((x for x in report["signals"] if x["id"] == req.signal), None)
    if not signal or report["fingerprint"] != req.fingerprint:
        raise HTTPException(409, "Refresh the evidence before requesting a review.")
    context = facts(report, signal)

    def log(action):
        with store.locked(t) as c:
            store.log(c, t, "Operations review " + action, req.signal + " " + req.lens)

    await run_in_threadpool(log, "requested")
    try:
        answer = await _consult(req.lens, context)
    except Exception:
        await run_in_threadpool(log, "failed")
        raise HTTPException(
            502, "Review unavailable or invalid. No automatic retry."
        ) from None
    if (await run_in_threadpool(snapshot))["fingerprint"] != req.fingerprint:
        await run_in_threadpool(log, "discarded")
        raise HTTPException(409, "Evidence changed during review. Response discarded.")
    await run_in_threadpool(log, "completed")
    return dict(
        **answer.model_dump(), sources={k: context[k] for k in answer.references}
    )
