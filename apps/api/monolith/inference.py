"""One durable, pre-dispatch validation allowance shared by API and RQ.

Amounts are integer micro-USD, rounded up. This bounds requests made through
this application with operator-supplied prices. It cannot cap provider bills.
"""

import json
import os
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation, ROUND_CEILING
from uuid import uuid4

from sqlalchemy import select

from . import store
from .access import current_principal
from .portable_investigation import InvestigationError
from .runtime_config import require_model_calls

WORKFLOWS = {
    "investigation",
    "analysis",
    "operations",
    "draft",
    "expert",
    "alternatives",
    "rehearsal",
}
VALIDATION_LIMIT = 20
# No configured tenant can be this non-printable internal namespace.
POOL = "\x1fmonolith-inference"
ACTIVE = ContextVar("inference_allocation", default=None)


def fail(reason):
    raise InvestigationError("Inference blocked. " + reason)


def _whole(name, low, high):
    try:
        n = int(os.environ[name])
        if low <= n <= high:
            return n
    except (KeyError, ValueError):
        pass
    fail("Check " + name)


def _decimal(value):
    d = Decimal(str(value))
    if not d.is_finite() or not Decimal("0.000001") <= d <= 1000000:
        raise ValueError
    return d.quantize(Decimal("0.000001"), rounding=ROUND_CEILING)


@dataclass(frozen=True)
class Policy:
    model: str
    workflows: frozenset
    limit: int
    prior: int
    cap: int
    inputs: int
    input_price: Decimal
    output_price: Decimal

    def cost(self, inputs, outputs):
        return int(
            (inputs * self.input_price + outputs * self.output_price).to_integral_value(
                rounding=ROUND_CEILING
            )
        )


def policy(*, workflows=None, limit=None):
    model = os.getenv("OPENAI_MODEL") or "gpt-4.1-mini"
    workflows = frozenset(
        x.strip()
        for x in (workflows or os.getenv("MONOLITH_INFERENCE_WORKFLOWS", "")).split(",")
    )
    if not workflows <= WORKFLOWS:
        fail("Provide an explicit workflow allowlist.")
    try:
        rates = json.loads(os.environ["OPENAI_MODEL_PRICING_JSON"])[model]
        ip = _decimal(rates["input_per_million_usd"])
        op = _decimal(rates["output_per_million_usd"])
        # Never budget on an assumed cache hit.
        if "cached_input_per_million_usd" in rates:
            ip = max(ip, _decimal(rates["cached_input_per_million_usd"]))
        cap = Decimal(os.environ["MONOLITH_INFERENCE_BUDGET_USD"])
        if not cap.is_finite() or not Decimal("0.000001") <= cap <= 1000000:
            raise ValueError
    except (KeyError, InvalidOperation, ValueError, TypeError):
        fail("Set conservative rates and the remaining USD allocation.")
    return Policy(
        model,
        workflows,
        limit or _whole("MONOLITH_VALIDATION_CALL_LIMIT", 1, VALIDATION_LIMIT),
        _whole("MONOLITH_VALIDATION_PRIOR_CALLS", 0, VALIDATION_LIMIT),
        int(cap * 1000000),
        _whole("MONOLITH_INPUT_TOKENS_PER_CALL", 1024, 1000000),
        ip,
        op,
    )


def _ledger(c):
    r = store.records.c
    raw = c.scalar(
        select(r.payload).where(r.tenant == POOL, r.kind == "inference", r.id == "v1")
    )
    return json.loads(raw) if raw else {"paused": False, "receipts": {}}


@contextmanager
def _transaction():
    with store.locked(POOL) as c:
        state = _ledger(c)
        yield state
        store.put(c, POOL, "inference", "v1", state)


def pause(enabled=True):
    """Database-wide stop. Pausing never removes history or refunds a hold."""
    with _transaction() as state:
        state["paused"] = enabled


def status():
    with store.engine.connect() as c:
        return _ledger(c)


def _totals(state):
    rows = state["receipts"].values()
    return (sum(x["calls"] for x in rows), sum(x["micro_usd"] for x in rows))


def _safe(p, workflow):
    require_model_calls()
    who = current_principal()
    if os.getenv("MONOLITH_TEAM_DEMO") == "1" or (
        who and (who.role != "admin" or who.legacy)
    ):
        fail("Use a named administrator outside the demo.")
    if workflow not in p.workflows:
        fail("Workflow disabled.")
    if (
        workflow in {"draft", "expert", "alternatives"}
        and os.getenv("MONOLITH_TEAM_AI") != "1"
    ):
        fail("Team inference disabled.")


class Allocation:
    """Reserve the whole operation before the first request. No lock spans I/O."""

    def __init__(self, workflow, calls, per_call, outputs):
        self.id = uuid4().hex
        self.workflow = workflow
        self.calls = calls
        self.per_call = per_call
        self.outputs = min(outputs, calls * per_call)
        self.policy = None

    def begin(self, byte_count, model, requested):
        p = policy()
        _safe(p, self.workflow)
        if p.model != model or (self.policy and self.policy != p):
            fail("Model or allowance changed.")
        # Text-only Responses payload, including tools and JSON schema. Add room
        # for protocol formatting. Operators must validate the bound per endpoint.
        if byte_count + 1024 > p.inputs or not 1 <= requested <= self.per_call:
            fail("Request exceeds its token envelope.")
        with _transaction() as state:
            calls, charged = _totals(state)
            if state["paused"] or state.get("blocked"):
                fail("Operator review required.")
            limits = [p.limit, p.prior, p.cap]
            if state.setdefault("limits", limits) != limits:
                fail("Inconsistent allowance across workers.")
            if not self.policy:
                # Reserve a separate rounded estimate per call, even for small rates.
                estimate = self.calls * p.cost(p.inputs, self.per_call)
                if calls + self.calls + p.prior > p.limit or charged + estimate > p.cap:
                    fail("Insufficient call or monetary allowance.")
                state["receipts"][self.id] = dict(
                    workflow=self.workflow,
                    calls=self.calls,
                    micro_usd=estimate,
                    at=datetime.now(UTC).isoformat(),
                    status="reserved",
                    attempts=[],
                )
            row = state["receipts"][self.id]
            items = row["attempts"]
            spent = sum(x.get("output", x["maximum"]) for x in items)
            if len(items) >= self.calls or requested + spent > self.outputs:
                fail("Attempt exhausted.")
            items.append(
                dict(
                    maximum=requested,
                    status="uncertain",
                    micro_usd=p.cost(p.inputs, requested),
                )
            )
            index = len(items) - 1
        self.policy = p
        return index

    def measured(self, index, usage):
        if not isinstance(usage, dict):
            return
        i, o = usage.get("input_tokens"), usage.get("output_tokens")
        if any(type(n) is not int or n < 0 for n in (i, o)) or i == 0:
            return
        with _transaction() as state:
            item = state["receipts"][self.id]["attempts"][index]
            price = self.policy.cost(i, o)
            if i > self.policy.inputs or o > item["maximum"]:
                state["blocked"] = True
                item["micro_usd"] = max(price, item["micro_usd"])
            else:
                item.update(status="measured", input=i, output=o, micro_usd=price)

    def close(self):
        if not self.policy:
            return
        with _transaction() as state:
            row = state["receipts"][self.id]
            items = row["attempts"]
            row.update(
                calls=len(items),
                micro_usd=sum(x["micro_usd"] for x in items),
                status="held"
                if any(x["status"] == "uncertain" for x in items)
                else "reconciled",
            )


@contextmanager
def allocation(workflow, calls, per_call, outputs):
    previous = ACTIVE.get()
    if previous:
        if previous.workflow != workflow:
            fail("Mismatched workflow.")
        yield
        return
    group = Allocation(workflow, calls, per_call, outputs)
    token = ACTIVE.set(group)
    try:
        yield
    finally:
        ACTIVE.reset(token)
        group.close()


async def request_guard(request):
    group = ACTIVE.get()
    if (
        group is None
        or request.method != "POST"
        or not request.url.path.endswith("/responses")
    ):
        fail("No bounded Responses operation.")
    data = json.loads(request.content)
    if (
        data.get("store") is not False
        or data.get("stream")
        or (data.get("tools") and group.workflow not in {"analysis", "investigation"})
    ):
        fail("Disallowed model capability.")
    maximum = data.get("max_output_tokens")
    if type(maximum) is not int:
        fail("Missing output bound.")
    request.extensions["allocation_index"] = group.begin(
        len(request.content), data.get("model"), maximum
    )


async def response_usage(response):
    if response.status_code != 200:
        return
    await response.aread()
    try:
        data = response.json()
    except ValueError:
        return
    if isinstance(data, dict) and data.get("status") == "completed":
        ACTIVE.get().measured(
            response.request.extensions["allocation_index"], data.get("usage")
        )


def readiness():
    """No secrets, request contents, tenant data or past provider payloads."""
    try:
        p = policy()
    except InvestigationError:
        return {"configured": False, "status": "incomplete"}
    state = status()
    same = state.get("limits", [p.limit, p.prior, p.cap]) == [p.limit, p.prior, p.cap]
    calls, charged = _totals(state)
    blocked = state.get("blocked") or state["paused"] or not same
    return {
        "configured": True,
        "workflows": sorted(p.workflows),
        "status": "blocked"
        if blocked
        else "exhausted"
        if (p.prior + calls >= p.limit or charged >= p.cap)
        else "configured",
    }


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Shared inference validation allowance"
    )
    parser.add_argument("action", choices=["status", "pause", "resume"])
    args = parser.parse_args()
    if args.action != "status":
        pause(args.action == "pause")
    print(json.dumps({"policy": readiness(), "ledger": status()}, indent=2))
