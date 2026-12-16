"""Tenant-scoped records. All read-modify-write operations use store.locked."""

import json
import os
from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import select

from . import store
from .access import current_principal


def named():
    who = current_principal()
    if who.legacy or (who.role == "demo" and os.getenv("MONOLITH_TEAM_DEMO") != "1"):
        raise HTTPException(403, "Use a named workspace identity for team operations.")
    return who


def now():
    return datetime.now(UTC).isoformat()


def get(c, t, kind, key, default=None):
    r = store.records.c
    row = c.scalar(
        select(r.payload).where(r.tenant == t, r.kind == "team/" + kind, r.id == key)
    )
    return json.loads(row) if row else default


def put(c, t, kind, key, value):
    store.put(c, t, "team/" + kind, key, value)


def all_of(c, t, kind):
    r = store.records.c
    return [
        json.loads(v)
        for v in c.scalars(
            select(r.payload)
            .where(r.tenant == t, r.kind == "team/" + kind)
            .order_by(r.id)
        )
    ]


def project(c, t, pid, revision=None):
    p = get(c, t, "project", pid)
    if not p:
        raise HTTPException(404, "Project unavailable")
    if revision is not None and revision != p["revision"]:
        raise HTTPException(
            409,
            "Project changed on another device. Review the latest version before saving.",
        )
    return p


def record(c, t, p, event, detail=""):
    who = named()
    p["revision"] += 1
    p["history"].append(
        {
            "event": event,
            "detail": detail,
            "actor": who.actor,
            "role": who.role,
            "at": now(),
            "revision": p["revision"],
        }
    )
    put(c, t, "project", p["id"], p)
    store.log(c, t, "Team " + event, p["id"] + " r" + str(p["revision"]))
