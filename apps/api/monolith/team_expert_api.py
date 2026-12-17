"""Shared specialist conversations and versioned, human-reviewed project guidance."""

import json
import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field

from . import store
from . import team_agents as agents
from .access import require_capability, tenant
from .team_api import editable, invalidate, version
from .team_expertise import (
    METHOD,
    conflict,
    descendants,
    evidence,
    guidance,
    local_answer,
    retrieve,
    review_signals,
)
from .team_planning import STEPS, Strict
from .team_store import all_of, get, named, now, project, put, record

router = APIRouter(prefix="/api/team/projects/{pid}/expert")
TEXT_STEPS = (*agents.INSTRUCTIONS, "review")
LIMIT = 24


class Proposal(Strict):
    revision: int
    step: str
    kind: Literal["method", "preference", "correction", "standard"]
    text: str = Field(min_length=1, max_length=600)
    share: bool = False
    feedback_version: int | None = Field(default=None,ge=1)
    rule: Literal["", "include", "exclude", "each", "length", "confirm"] = ""
    value: str = Field(default="", max_length=120)


class Decision(Strict):
    revision: int
    id: int = Field(ge=1)
    action: Literal["approve", "reject", "retire"]


def check_step(step):
    if step not in STEPS:
        raise HTTPException(422, "Unknown specialist step.")


@router.post("/propose")
def propose(pid: str, req: Proposal, t: str = Depends(tenant)):
    who = named()
    check_step(req.step)
    if req.kind == "standard":
        if req.rule == "confirm":
            if req.value:
                raise HTTPException(
                    422, "Reviewer confirmations only need a description."
                )
        elif req.step not in TEXT_STEPS or not req.rule or not req.value:
            raise HTTPException(422, "Choose a text standard, test and value.")
        if req.rule == "length" and not (
            req.value.isdecimal() and 1 <= int(req.value) <= 16000
        ):
            raise HTTPException(422, "Enter a line length between 1 and 16,000.")
    elif req.rule or req.value:
        raise HTTPException(422, "Only standards support automated tests.")
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        items = p.setdefault("knowledge", [])
        if req.feedback_version:
            versions = p["nodes"][req.step]["versions"]
            if (req.kind != "correction" or req.feedback_version > len(versions)
                    or versions[req.feedback_version-1].get("decision") != "rejected"):
                raise HTTPException(422, "Choose an existing reviewer correction.")
            if any(m["step"] == req.step and m.get("feedback_version") == req.feedback_version
                   and m["status"] in ("pending","approved") for m in items):
                raise HTTPException(409, "Feedback already proposed or approved.")
        if sum(m["status"] in ("pending", "approved") for m in items) >= 60:
            raise HTTPException(
                409, "Retire or decline older guidance before adding more."
            )
        key = len(items) + 1
        items.append(
            {
                **req.model_dump(),
                "id": key,
                "actor": who.actor,
                "at": now(),
                "status": "pending",
                "targets": descendants(req.step) if req.share else [req.step],
            }
        )
        record(c, t, p, "Guidance proposed", f"{req.step} · #{key}")
    return {"id": key}


@router.post("/decide")
def decide(pid: str, req: Decision, t: str = Depends(tenant)):
    who = named()
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        item = next((m for m in p.get("knowledge", []) if m["id"] == req.id), None)
        expected = "approved" if req.action == "retire" else "pending"
        if not item or item["status"] != expected:
            raise HTTPException(409, "Review the current guidance proposal.")
        if req.action == "retire":
            item.update(status="retired", retired_by=who.actor, retired_at=now())
        else:
            item.update(
                status="approved" if req.action == "approve" else "rejected",
                reviewer=who.actor,
                reviewed_at=now(),
            )
        key = item["step"]
        detail = f"{key} · #{req.id} · {item['status']}"
        if req.action != "reject":
            node = p["nodes"][key]
            # An updated policy must be checked against the actual saved work.
            # Carry authored text forward for review. System outputs must be rebuilt.
            carry = key in TEXT_STEPS and node["state"] in (
                "review",
                "approved",
                "rejected",
            )
            affected = invalidate(p, key)
            if carry:
                version(p, key, node["versions"][-1]["text"], "guidance review")
            detail += " · recheck " + affected
        record(c, t, p, "Guidance decision", detail)


def thread(c, t, pid, step):
    return get(c, t, "discussion", pid + "/" + step, {"cursor": "", "turns": []})


@router.get("/{step}")
def inspect(pid: str, step: str, revision: int, t: str = Depends(tenant)):
    named()
    check_step(step)
    with store.engine.connect() as c:
        p = project(c, t, pid, revision)
        history = thread(c, t, pid, step)
        tip, target = guidance(p, step)
        if (
            step == "build"
            and p["after"]
            and project(c, t, p["after"])["nodes"]["launch"]["state"] != "approved"
        ):
            tip, target = (
                "Wait for the prerequisite project release. Check the schedule.",
                "schedule",
            )
        rows = evidence(p, step)
        return dict(
            **history,
            signals=review_signals(p, step, rows, all_of(c,t,"project")),
            method=METHOD[step],
            recommendation=tip,
            target=target,
            references=len(rows),
            targets=descendants(step),
        )


class ThreadChange(Strict):
    revision: int
    step: str
    cursor: str = Field(max_length=32)


class Question(ThreadChange):
    question: str = Field(min_length=1, max_length=800)
    provider: Literal["local", "agent"] = "local"


def current(c, t, pid, req):
    p = project(c, t, pid, req.revision)
    history = thread(c, t, pid, req.step)
    if history["cursor"] != req.cursor:
        raise HTTPException(
            409, "The conversation changed. Reload the discussion before continuing."
        )
    return p, history


@router.post("/clear")
def clear(pid: str, req: ThreadChange, t: str = Depends(tenant)):
    named()
    check_step(req.step)
    with store.locked(t) as c:
        current(c, t, pid, req)
        put(
            c,
            t,
            "discussion",
            pid + "/" + req.step,
            {"cursor": uuid.uuid4().hex, "turns": []},
        )
        store.log(c, t, "Team discussion cleared", pid + "/" + req.step)


async def model_answer(p, req, ranked, previous):
    rows = {r["ref"]: r for _, r in ranked[:16]}
    if not rows:
        raise HTTPException(
            409, "Add evidence or approved inputs before asking the model."
        )
    result = await agents.AgentProvider("expert").complete(
        req.step,
        {
            "question": req.question,
            "method": METHOD[req.step],
            "state": p["nodes"][req.step]["state"],
            "previous_exchange": {
                "question": previous["question"],
                "answer": previous["answer"][:1200],
            }
            if previous
            else None,
            "records": list(rows.values()),
        },
        "Answer the question as a specialist using only the supplied records. Raw sources and the previous exchange are unverified. "
        "Describe gaps. Return JSON with answer (string) and refs (a nonempty list of exact record ref values).",
    )
    value = json.loads(result)
    refs, answer = value["refs"], value["answer"]
    if (
        not isinstance(answer, str)
        or not answer.strip()
        or len(answer) > 4000
        or not isinstance(refs, list)
        or not 1 <= len(refs) <= 8
        or any(not isinstance(ref, str) or ref not in rows for ref in refs)
    ):
        raise ValueError("Invalid evidence references")
    tip, target = guidance(p, req.step)
    return {
        "answer": answer,
        "citations": [rows[k] for k in refs],
        "recommendation": tip,
        "target": target,
    }


@router.post("/ask")
async def ask(pid: str, req: Question, t: str = Depends(tenant)):
    who = named()
    check_step(req.step)
    if req.provider == "agent":
        require_capability("models:run")
        if not agents.model_available():
            raise HTTPException(409, "Model guidance is disabled.")
    with store.engine.connect() as c:
        p, history = current(c, t, pid, req)
        waiting = (
            req.step == "build"
            and p["after"]
            and project(c, t, p["after"])["nodes"]["launch"]["state"] != "approved"
        )
    previous = next(
        (
            turn
            for turn in reversed(history["turns"])
            if turn["revision"] == req.revision and turn["actor"] == who.actor
        ),
        None,
    )
    if req.provider == "agent" and (warning := conflict(p, req.step)):
        raise HTTPException(409, warning + " Project search remains available.")
    ranked = retrieve(evidence(p, req.step), req.question, previous)
    if req.provider == "agent":
        try:
            result = await model_answer(p, req, ranked, previous)
        except HTTPException:
            raise
        except Exception:  # noqa: BLE001 - conceal provider payloads and errors.
            with store.locked(t) as c:
                store.log(c, t, "Team expert model failed", pid + "/" + req.step)
            raise HTTPException(
                502, "No verified model response. Try project search or retry."
            ) from None
    else:
        result = local_answer(p, req.step, req.question, ranked)
    if waiting:
        result.update(
            recommendation="Wait for the prerequisite project release. Check the schedule.",
            target="schedule",
        )
    with store.locked(t) as c:
        _, history = current(c, t, pid, req)
        key = uuid.uuid4().hex
        turn = dict(
            **result,
            at=now(),
            actor=who.actor,
            revision=req.revision,
            provider=req.provider,
            question=req.question,
            id=key,
        )
        history = {"turns": (history["turns"] + [turn])[-LIMIT:], "cursor": key}
        put(c, t, "discussion", pid + "/" + req.step, history)
        store.log(
            c, t, "Team expert question", pid + "/" + req.step + " · " + req.provider
        )
        return history
