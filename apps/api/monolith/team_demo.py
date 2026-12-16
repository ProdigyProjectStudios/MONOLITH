"""One-use invitation codes and independently revocable, synthetic guest tenants."""

import hashlib
import hmac
import json
import re
import secrets
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import Field
from sqlalchemy import delete, select

from . import store
from .access import Principal, as_principal, tenant
from .team_api import create_project
from .team_planning import Strict
from .team_store import all_of, get, named, put

router = APIRouter(prefix="/api/team/demo")
PREFIX = "guest:"
CREDENTIAL = re.compile(r"([0-9a-f]{32})\.([A-Za-z0-9_-]{43})")


def clock():
    return datetime.now(UTC)


def digest(secret):
    return hashlib.sha256(secret.encode("ascii")).hexdigest()


def status(item):
    if item.get("revoked"):
        return "revoked"
    if clock() >= datetime.fromisoformat(item["expires"]):
        return "expired"
    return "active" if item.get("session_hash") else "invited"


def summary(item):
    return {k: item[k] for k in ("id", "label", "created", "expires", "actor")} | {
        "status": status(item)
    }


def lookup(c, key):
    r = store.records.c
    row = c.execute(
        select(r.tenant, r.payload).where(r.kind == "team/invitation", r.id == key)
    ).one_or_none()
    return (row.tenant, json.loads(row.payload)) if row else (None, None)


def guest(key):
    return Principal(PREFIX + key, "Demo guest", "guest")


def authenticate(value):
    match = CREDENTIAL.fullmatch(value)
    if not match:
        return None
    key, secret = match.groups()
    with store.engine.connect() as c:
        _, item = lookup(c, key)
        if (
            item
            and status(item) == "active"
            and hmac.compare_digest(item["session_hash"], digest(secret))
        ):
            return guest(key)
    return None


class Invite(Strict):
    label: str = Field(min_length=1, max_length=80)


@router.get("/invitations")
def list_invites(t: str = Depends(tenant)):
    named()
    with store.engine.connect() as c:
        return sorted(
            [summary(i) for i in all_of(c, t, "invitation")],
            key=lambda i: i["created"],
            reverse=True,
        )


@router.post("/invitations")
def issue(req: Invite, t: str = Depends(tenant)):
    who = named()
    key, secret = uuid.uuid4().hex, secrets.token_urlsafe(32)
    created = clock()
    item = {
        "id": key,
        "label": req.label,
        "actor": who.actor,
        "created": created.isoformat(),
        "expires": (created + timedelta(hours=24)).isoformat(),
        "code_hash": digest(secret),
    }
    with store.locked(t) as c:
        if (
            sum(status(i) in ("invited", "active") for i in all_of(c, t, "invitation"))
            >= 50
        ):
            raise HTTPException(
                409, "Revoke an existing invitation before creating more."
            )
        put(c, t, "invitation", key, item)
        store.log(c, t, "Demo invitation issued", key)
    return {**summary(item), "code": key + "." + secret}


@router.post("/invitations/{key}/revoke")
def revoke(key: str, t: str = Depends(tenant)):
    named()
    if not re.fullmatch("[0-9a-f]{32}", key):
        raise HTTPException(404, "Invitation unavailable.")
    with store.locked(PREFIX + key) as c:
        item = get(c, t, "invitation", key)
        if not item:
            raise HTTPException(404, "Invitation unavailable.")
        end_session(c, t, item)


def end_session(c, owner, item):
    item.update(revoked=clock().isoformat())
    item.pop("session_hash", None)
    item.pop("code_hash", None)
    put(c, owner, "invitation", item["id"], item)
    store.log(c, owner, "Demo access revoked", item["id"])


@router.post("/leave")
def leave(t: str = Depends(tenant)):
    if named().role != "guest":
        raise HTTPException(403, "Use a demonstration invitation.")
    with store.locked(t) as c:
        owner, item = lookup(c, t.removeprefix(PREFIX))
        if item:
            end_session(c, owner, item)


@router.post("/redeem")
def redeem(request: Request, response: Response):
    # Use the Authorization header so validation errors cannot echo a code or put it in a URL.
    headers = request.headers.getlist("authorization")
    match = (
        CREDENTIAL.fullmatch(headers[0][7:])
        if len(headers) == 1 and headers[0].startswith("Invite ")
        else None
    )
    denied = HTTPException(
        401,
        "Invitation invalid, used, expired or revoked.",
        headers={"Cache-Control": "no-store"},
    )
    if not match:
        raise denied
    key, secret = match.groups()
    who = guest(key)
    with store.locked(who.tenant) as c:
        owner, item = lookup(c, key)
        if (
            not item
            or status(item) != "invited"
            or not hmac.compare_digest(item["code_hash"], digest(secret))
        ):
            raise denied
        token = secrets.token_urlsafe(32)
        item.pop("code_hash")
        item.update(session_hash=digest(token), redeemed=clock().isoformat())
        put(c, owner, "invitation", key, item)
        store.log(c, owner, "Demo invitation redeemed", key)
        with as_principal(who):
            brief = (
                "Fictional studio serving independent bookshops. Help owners book an accessible "
                "design consultation. Use plain language and avoid unverified sales promises."
            )
            create_project(
                c,
                who.tenant,
                who,
                "Alder & Ink Studio",
                "Morgan",
                ["Home", "Contact"],
                clock().date() + timedelta(days=14),
                [("brief.txt", brief.encode(), brief)],
            )
    response.headers["Cache-Control"] = "no-store"
    return {"token": "demo_" + key + "." + token, "expires": item["expires"]}


@router.get("/session")
def session(t: str = Depends(tenant)):
    if named().role != "guest":
        raise HTTPException(403, "Use a demonstration invitation.")
    with store.engine.connect() as c:
        _, item = lookup(c, t.removeprefix(PREFIX))
        if not item or status(item) != "active":
            raise HTTPException(401, "Demo access ended.")
        return {"expires": item["expires"]}


def prune_guests():
    """Daily retention pass. Access ends immediately, independent of cleanup."""
    r = store.records.c
    with store.engine.connect() as c:
        keys = [
            row.id
            for row in c.execute(
                select(r.id, r.payload).where(r.kind == "team/invitation")
            )
            if status(json.loads(row.payload)) in ("expired", "revoked")
        ]
    for key in keys:
        if not re.fullmatch("[0-9a-f]{32}", key):
            continue
        tenant_id = PREFIX + key
        with store.locked(tenant_id) as c:
            owner, item = lookup(c, key)
            if not item or status(item) not in ("expired", "revoked"):
                continue
            c.execute(delete(store.records).where(r.tenant == tenant_id))
            c.execute(delete(store.audit).where(store.audit.c.tenant == tenant_id))
            c.execute(
                delete(store.records).where(
                    r.tenant == owner, r.kind == "team/invitation", r.id == key
                )
            )
