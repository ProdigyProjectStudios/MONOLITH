"""One dependency graph for execution, shared capacity and commercial reporting."""

from collections import Counter
from datetime import date, datetime, timedelta

from pydantic import BaseModel, ConfigDict, Field

# Keys in topological order. Effort is active labour in whole hours, excluding gates.
STEPS = {
    "scope": ("Discovery brief", "Strategy", 2, []),
    "brand": ("Brand system", "Design", 3, []),
    "cost": ("Cost and scope limit", "Delivery", 1, ["scope"]),
    "position": ("Positioning", "Strategy", 3, ["brand", "scope", "cost"]),
    "map": ("Sitemap", "Production", 2, ["scope", "cost"]),
    "creative": ("Creative direction", "Design", 4, ["position"]),
    "seo": ("Search strategy", "Content", 3, ["map"]),
    "copy": ("Page copy", "Content", 5, ["position", "seo"]),
    "build": ("Website production", "Production", 8, ["copy", "creative", "seo"]),
    "qa": ("Automated QA", "Production", 2, ["build"]),
    "review": ("Client communication", "Delivery", 1, ["qa", "copy"]),
    "launch": ("Launch authorisation", "Delivery", 1, ["review"]),
}
DEPARTMENTS = sorted({row[1] for row in STEPS.values()})


class Strict(BaseModel):
    model_config = ConfigDict(
        extra="forbid", str_strip_whitespace=True, allow_inf_nan=False
    )


class Capacity(Strict):
    revision: int = Field(ge=0)
    people: dict[str, int] = Field(min_length=1, max_length=50)
    review_days: int = Field(ge=0, le=30)


class Budget(Strict):
    revision: int = Field(ge=0)
    fee: float | None = Field(default=None, ge=0, le=1e9)
    extras: float = Field(ge=0, le=1e8)
    rates: dict[str, float]
    estimates: dict[str, int]
    baseline: dict[str, float]
    baseline_cost: float | None = Field(default=None, ge=0, le=1e9)
    reference: str = Field(default="", max_length=240)


def defaults(pages):
    return {
        "fee": None,
        "extras": 0,
        "rates": {k: 60 for k in DEPARTMENTS},
        "estimates": {
            k: hours + (pages - 1 if k in ("copy", "build") else 0)
            for k, (_, _, hours, _) in STEPS.items()
        },
        "baseline": {},
        "baseline_cost": None,
        "reference": "",
    }


def commercial(p, now):
    """Compare like-for-like labour at frozen project rates. Never infer actuals."""
    b = p["budget"]
    logged, remaining = Counter(), Counter()
    closed = p.get("closed")
    for entry in p["time"]:
        logged[entry["department"]] += entry["hours"]
    bottlenecks = []
    for key, n in p["nodes"].items():
        if n["state"] not in ("approved", "review"):
            remaining[STEPS[key][1]] += b["estimates"][key]
        for version in n["versions"]:
            end = version.get("until", now.isoformat())
            hours = (
                datetime.fromisoformat(end) - datetime.fromisoformat(version["at"])
            ).total_seconds() / 3600
            bottlenecks.append(
                {
                    "step": key,
                    "version": version["version"],
                    "hours": round(hours, 2),
                    "result": version.get("decision", "open"),
                }
            )
    rows = []
    for dept in DEPARTMENTS:
        planned = sum(b["estimates"][k] for k, row in STEPS.items() if row[1] == dept)
        # Keep original effort until hours have been reconciled, including completed steps.
        projected = max(planned, logged[dept] + remaining[dept])
        baseline = b["baseline"].get(dept)
        rate = b["rates"][dept]
        measured = bool(closed and b["reference"] and baseline is not None)
        rows.append(
            {
                "department": dept,
                "projected": projected,
                "logged": round(logged[dept], 2),
                "forecast_saved": None
                if baseline is None
                else round(baseline - projected, 2),
                "actual_saved": round(baseline - logged[dept], 2) if measured else None,
                "rate": rate,
            }
        )

    def totals(actual):
        if actual and not closed:
            return None
        fee = closed["revenue"] if actual else b["fee"]
        cost = sum(x["rate"] * x["logged" if actual else "projected"] for x in rows)
        savings = [x["actual_saved" if actual else "forecast_saved"] for x in rows]
        saving = (
            None
            if None in savings
            else round(sum(x["rate"] * s for x, s in zip(rows, savings)), 2)
        )
        delivery = round(cost + (closed["extras"] if actual else b["extras"]), 2)
        profit = None if fee is None else round(fee - delivery, 2)
        comparable = b.get("baseline_cost")
        reduction = (
            round(comparable - delivery, 2)
            if comparable is not None and (not actual or b["reference"])
            else None
        )
        return {
            "cost": delivery,
            "labour_reduction": saving,
            "delivery_reduction": reduction,
            "profit": profit,
            "margin": round(100 * profit / fee, 1) if fee else None,
        }

    return {
        "rows": rows,
        "forecast": totals(False),
        "actual": totals(True),
        "waits": sorted(bottlenecks, key=lambda x: -x["hours"]),
    }


def schedule(projects, capacity, today: date):
    """Reserve non-overlapping worker hours, backfilling gaps while gates wait."""
    while today.weekday() > 4:
        today += timedelta(days=1)

    def business(day):
        return today + timedelta(days=day + 2 * ((today.weekday() + day) // 5))

    people = capacity["people"]
    booked = {person: Counter() for person in people}
    loads = Counter({person: 0 for person in people})
    plans, finished = {}, {}
    lookup = {p["id"]: p for p in projects}

    def plan(p):
        pid = p["id"]
        if pid in plans:
            return
        before = p.get("after")
        if before:
            plan(lookup[before])
        finish, tasks = {}, []
        for k, (_, dept, _, deps) in STEPS.items():
            state = p["nodes"][k]["state"]
            start = max((finish[d] for d in deps), default=0)
            if before and k == "build":
                start = max(start, finished[before])
            if state == "approved":
                finish[k] = 0
                continue
            hours = 0 if state == "review" else p["budget"]["estimates"][k]

            def fitted(person, start=start, hours=hours):
                day, left, slots = start, hours, []
                while left:
                    count = min(left, people[person] - booked[person][day])
                    if count:
                        slots.append((day, count))
                    day += 1
                    left -= count
                return day, loads[person] / people[person], person, slots

            assigned = p["nodes"][k].get("assignee")
            eligible = [assigned] if assigned in people else people
            end, _, owner, slots = min(map(fitted, eligible))
            # Compare to uninterrupted access to this same worker, excluding reviews.
            duration = (hours + people[owner] - 1) // people[owner]
            for day, used in slots:
                booked[owner][day] += used
            loads[owner] += hours
            finish[k] = end + capacity["review_days"]
            tasks.append(
                {
                    "step": k,
                    "department": dept,
                    "owner": owner if hours else "Reviewer",
                    # Offsets are weekdays from the same UTC origin for every task.
                    "slots": slots,
                    "capacity_wait": end - start - duration,
                    "hours": hours,
                    "start": business(slots[0][0] if slots else start).isoformat(),
                    "finish": business(max(0, finish[k] - 1)).isoformat(),
                }
            )
        finished[pid] = finish["launch"]
        due = date.fromisoformat(p["deadline"])
        delivered = p["nodes"]["launch"]["state"] == "approved"
        eta = (
            datetime.fromisoformat(p["nodes"]["launch"]["versions"][-1]["until"]).date()
            if delivered
            else business(max(0, finished[pid] - 1))
        )
        plans[pid] = {
            "tasks": tasks,
            "eta": eta.isoformat(),
            "late": (eta - due).days,
            "delivered": delivered,
            "hours": sum(x["hours"] for x in tasks),
        }

    for p in sorted(projects, key=lambda p: (p["deadline"], p["id"])):
        plan(p)
    return {
        "plans": plans,
        "loads": dict(loads),
        "booked": booked,
        "origin": today.isoformat(),
        "members": list(people),
    }
