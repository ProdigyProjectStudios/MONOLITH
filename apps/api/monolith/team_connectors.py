"""OAuth connections and one-shot approvals. Never replay ambiguous writes."""

import base64
import hashlib
import json
import os
import re
import secrets
import time
from email.message import EmailMessage
from urllib.parse import urlencode, urlsplit

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import HTMLResponse
from pydantic import Field

from . import store
from .access import as_principal, configured_actor, tenant
from .team_planning import Strict
from .team_store import get, named, now, project, put, record

router = APIRouter(prefix="/api/team")
SCOPES = {
    "gmail": "https://www.googleapis.com/auth/gmail.metadata https://www.googleapis.com/auth/gmail.send",
    "drive": "https://www.googleapis.com/auth/drive.file",
    "asana": "workspaces:read tasks:read tasks:write",
}
GOOGLE = "https://www.googleapis.com"
ASANA = "https://app.asana.com"
MAIL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
TASKS = ASANA + "/api/1.0/tasks"
CALLBACK = "/api/team/oauth/callback"
COOKIE = "__Host-monolith-team"


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def config(service):
    if service not in SCOPES:
        raise HTTPException(404, "Unsupported service")
    prefix = "MONOLITH_" + service.upper()
    cid, secret = (
        os.getenv(prefix + tail) for tail in ("_CLIENT_ID", "_CLIENT_SECRET")
    )
    origin = os.getenv("MONOLITH_OAUTH_ORIGIN", "").rstrip("/")
    url = urlsplit(origin)
    try:
        box()
    except (ValueError, KeyError):
        raise HTTPException(409, "Configure the connector encryption key.") from None
    if not (
        cid
        and secret
        and url.scheme == "https"
        and url.hostname
        and not (url.username or url.password or url.path or url.query or url.fragment)
    ):
        raise HTTPException(
            409, "Configure this OAuth application and its HTTPS callback."
        )
    return {
        "client_id": cid,
        "client_secret": secret,
        "redirect_uri": origin + CALLBACK,
    }


def box():
    return Fernet(os.environ["MONOLITH_CONNECTOR_KEY"].encode())


def seal(data):
    return box().encrypt(json.dumps(data).encode()).decode()


def unseal(data, ttl=None):
    try:
        return json.loads(box().decrypt(data.encode(), ttl=ttl))
    except (InvalidToken, KeyError, ValueError):
        raise HTTPException(
            409, "Invalid or expired authorisation. Reconnect."
        ) from None


def exchange(service, fields):
    url = (
        ASANA + "/-/oauth_token"
        if service == "asana"
        else "https://oauth2.googleapis.com/token"
    )
    params = config(service)
    if fields["grant_type"] == "refresh_token":
        params.pop("redirect_uri")
    try:
        r = httpx.post(url, data={**params, **fields}, timeout=15)
        r.raise_for_status()
        data = r.json()
        if data.get("scope") and not set(SCOPES[service].split()).issubset(
            data["scope"].split()
        ):
            raise ValueError
        return {
            "token": data["access_token"],
            "refresh": data.get("refresh_token") or fields.get("refresh_token"),
            "expiry": time.time() + int(data.get("expires_in", 3600)),
        }
    except (KeyError, TypeError, ValueError, httpx.HTTPError):
        raise HTTPException(
            502, "Token exchange failed. Check grants and reconnect."
        ) from None


@router.post("/connections/{service}/start")
def start(service: str, response: Response, t: str = Depends(tenant)):
    who = named()
    if who.role == "demo":
        raise HTTPException(403, "External actions are disabled in demo mode.")
    params = config(service)
    params.pop("client_secret")
    browser = secrets.token_urlsafe(32)
    nonce = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    state = seal(
        {
            "tenant": t,
            "service": service,
            "actor": who.actor,
            "nonce": nonce,
            "browser": digest(browser),
        }
    )
    params.update(response_type="code", scope=SCOPES[service], state=state)
    if service == "asana":
        url = ASANA + "/-/oauth_authorize"
    else:
        url = "https://accounts.google.com/o/oauth2/v2/auth"
        challenge = (
            base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
            .decode()
            .rstrip("=")
        )
        params.update(
            access_type="offline",
            prompt="consent",
            code_challenge_method="S256",
            code_challenge=challenge,
        )
    with store.locked(t) as c:
        put(c, t, "oauth", service, {"nonce": nonce, "verifier": seal(verifier)})
        store.log(c, t, "Team OAuth started", service)
    response.set_cookie(
        COOKIE,
        browser,
        secure=True,
        httponly=True,
        samesite="lax",
        max_age=600,
        path="/",
    )
    return {"url": url + "?" + urlencode(params)}


@router.get("/oauth/callback")
def callback(request: Request, state: str = "", code: str = ""):
    s = unseal(state, 600)
    if not isinstance(s, dict) or not secrets.compare_digest(
        s.get("browser", ""), digest(request.cookies.get(COOKIE, ""))
    ):
        raise HTTPException(403, "Use the same browser to finish authorisation.")
    t, service = s["tenant"], s["service"]
    who = configured_actor(t, s["actor"])
    if not who or who.role != "admin" or who.legacy:
        raise HTTPException(403, "Account no longer authorised.")
    with as_principal(who):
        with store.locked(t) as c:
            grant = get(c, t, "oauth", service, {})
            if grant.get("nonce") != s["nonce"]:
                raise HTTPException(409, "Grant expired or already used.")
            put(c, t, "oauth", service, {"exchanging": s["nonce"]})
        if not code:
            raise HTTPException(400, "Consent cancelled. Return to MONOLITH.")
        fields = {"grant_type": "authorization_code", "code": code}
        if service != "asana":
            fields["code_verifier"] = unseal(grant["verifier"], 600)
        tokens = exchange(service, fields)
        if not tokens["refresh"]:
            raise HTTPException(409, "Offline access needed. Reconnect with consent.")
        with store.locked(t) as c:
            if get(c, t, "oauth", service).get("exchanging") != s["nonce"]:
                raise HTTPException(409, "This connection was superseded.")
            ident = secrets.token_hex(16)
            put(
                c,
                t,
                "credential",
                service,
                {
                    "id": ident,
                    "at": now(),
                    "secret": seal(dict(tenant=t, service=service, id=ident, **tokens)),
                },
            )
            put(c, t, "oauth", service, {})
            store.log(c, t, "Team OAuth connected", service)
    result = HTMLResponse(
        '<p>Connected. <a href="/?agency=team#agency-operations">Return to MONOLITH</a></p>',
        headers={
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "default-src 'none'",
        },
    )
    result.delete_cookie(COOKIE, secure=True, httponly=True)
    return result


@router.get("/connections")
def connections(t: str = Depends(tenant)):
    named()
    services = {}
    with store.engine.connect() as c:
        for service, scopes in SCOPES.items():
            try:
                config(service)
                configured = True
            except HTTPException:
                configured = False
            data = get(c, t, "credential", service, {})
            services[service] = {
                "configured": configured,
                "scopes": scopes,
                "connected": bool(data),
                "at": data.get("at"),
                "sync": data.get("sync"),
                "error": data.get("error"),
            }
    return services


@router.post("/connections/{service}/disconnect")
def disconnect(service: str, t: str = Depends(tenant)):
    named()
    if service not in SCOPES:
        raise HTTPException(404, "Unsupported service")
    with store.locked(t) as c:
        put(c, t, "credential", service, {})
        put(c, t, "oauth", service, {})
        store.log(c, t, "Team disconnected locally", service)


def token(t, service, ident=None):
    with store.locked(t) as c:
        data = get(c, t, "credential", service, {})
        if not data or (ident and data["id"] != ident):
            raise HTTPException(
                409, "Connection changed. Review the destination again."
            )
        s = unseal(data["secret"])
        if (s["tenant"], s["service"], s["id"]) != (t, service, data["id"]):
            raise HTTPException(409, "Invalid connection binding.")
        if s["expiry"] > time.time() + 60:
            return s["token"], data["id"]
        if data.get("refreshing", 0) > time.time():
            raise HTTPException(409, "Refresh in progress. Try again shortly.")
        data["refreshing"] = time.time() + 30
        put(c, t, "credential", service, data)
    try:
        s.update(
            exchange(
                service, {"grant_type": "refresh_token", "refresh_token": s["refresh"]}
            )
        )
    finally:
        with store.locked(t) as c:
            current = get(c, t, "credential", service, {})
            if current.get("id") != data["id"]:
                raise HTTPException(409, "Connection changed during refresh.")
            current.update(secret=seal(s), refreshing=0)
            put(c, t, "credential", service, current)
    return s["token"], data["id"]


def read(url, auth, params):
    for attempt in range(3):
        try:
            r = httpx.get(url, headers=auth, params=params, timeout=10)
            if r.is_success:
                return r.json()
            if r.status_code != 429 and r.status_code < 500:
                break
        except httpx.TransportError:
            pass
        if attempt < 2:
            time.sleep(0.25 * 2**attempt)
    raise HTTPException(502, "Sync failed. Check connection and retry.")


def pull(service, auth):
    if service == "gmail":
        rows = read(MAIL, auth, {"maxResults": 25}).get("messages", [])
        return {r["id"]: "Thread " + r["threadId"] for r in rows}
    if service == "drive":
        rows = read(
            GOOGLE + "/drive/v3/files",
            auth,
            {
                "pageSize": 25,
                "orderBy": "modifiedTime desc",
                "q": "trashed = false",
                "fields": "files(id,name)",
            },
        ).get("files", [])
        return {r["id"]: r["name"] for r in rows}
    spaces = read(ASANA + "/api/1.0/workspaces", auth, {"limit": 5})["data"]
    rows = [
        r
        for w in spaces
        for r in read(
            TASKS,
            auth,
            {
                "assignee": "me",
                "workspace": w["gid"],
                "limit": 25,
                "opt_fields": "name",
            },
        )["data"]
    ]
    return {r["gid"]: r["name"] for r in rows}


@router.post("/connections/{service}/sync")
def sync(service: str, t: str = Depends(tenant)):
    named()
    if service not in SCOPES:
        raise HTTPException(404, "Unsupported service")
    try:
        bearer, ident = token(t, service)
        result = pull(service, {"Authorization": "Bearer " + bearer})
    except (HTTPException, KeyError, TypeError, ValueError, httpx.HTTPError):
        with store.locked(t) as c:
            data = get(c, t, "credential", service, {})
            if data:
                data["error"] = "Could not sync. Check permissions, retry or reconnect."
                put(c, t, "credential", service, data)
            store.log(c, t, "Team sync failed", service)
        raise HTTPException(502, "Sync failed. Retry or reconnect.") from None
    with store.locked(t) as c:
        data = get(c, t, "credential", service, {})
        if data.get("id") != ident:
            raise HTTPException(409, "Connection changed.")
        data.update(sync={"at": now(), "items": result}, error="")
        put(c, t, "credential", service, data)
        store.log(c, t, "Team metadata synced", service + " · " + str(len(result)))


class Proposal(Strict):
    revision: int
    service: str
    step: str
    target: str = Field(min_length=1, max_length=250)
    title: str = Field(min_length=1, max_length=120)


@router.post("/projects/{pid}/proposals")
def propose(pid: str, req: Proposal, t: str = Depends(tenant)):
    who = named()
    if who.role == "demo":
        raise HTTPException(403, "External actions are disabled in demo mode.")
    if (
        req.service not in SCOPES
        or not req.title.isprintable()
        or req.service == "gmail"
        and (
            req.step != "review"
            or not re.fullmatch(
                r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", req.target
            )
        )
        or req.service == "asana"
        and not re.fullmatch("[0-9]+", req.target)
        or req.service == "drive"
        and not re.fullmatch("[A-Za-z0-9_-]+", req.target)
    ):
        raise HTTPException(
            422,
            "Check title, service and destination. Gmail requires approved client communication.",
        )
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        node = p["nodes"].get(req.step)
        data = get(c, t, "credential", req.service)
        if not data or not node or node["state"] != "approved":
            raise HTTPException(
                409, "Connect the service and approve this version first."
            )
        item = req.model_dump(exclude={"revision"})
        item.update(
            connection=data["id"],
            version=len(node["versions"]),
            body=node["versions"][-1]["text"],
        )
        key = digest(json.dumps(item, sort_keys=True))
        proposals = p.setdefault("proposals", {})
        if key in proposals and proposals[key]["state"] not in ("declined", "refused"):
            raise HTTPException(409, "Already proposed. Check the existing receipt.")
        proposals[key] = dict(**item, state="pending", author=who.actor, at=now())
        record(c, t, p, "Action proposed", req.service + " · " + key)


def deliver(item, bearer):
    headers = {"Authorization": "Bearer " + bearer}
    body, title, target = item["body"], item["title"], item["target"]
    if item["service"] == "gmail":
        msg = EmailMessage()
        msg["To"], msg["Subject"] = target, title
        msg.set_content(body)
        response = httpx.post(
            MAIL + "/send",
            json={"raw": base64.urlsafe_b64encode(msg.as_bytes()).decode()},
            headers=headers,
            timeout=15,
        )
    elif item["service"] == "drive":
        boundary = secrets.token_hex(20)
        headers["Content-Type"] = "multipart/related; boundary=" + boundary
        metadata = json.dumps(
            {"name": title, "parents": [target], "mimeType": "text/plain"}
        )
        content = (
            f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{metadata}\r\n"
            f"--{boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n{body}\r\n--{boundary}--\r\n"
        )
        response = httpx.post(
            GOOGLE + "/upload/drive/v3/files?uploadType=multipart",
            headers=headers,
            content=content.encode(),
            timeout=15,
        )
    else:
        response = httpx.post(
            TASKS,
            headers=headers,
            json={"data": {"projects": [target], "name": title, "notes": body}},
            timeout=15,
        )
    if response.status_code in (400, 401, 403, 404, 422, 429):
        return "refused", str(response.status_code)
    response.raise_for_status()
    payload = response.json()
    return "sent", payload["data"]["gid"] if item["service"] == "asana" else payload[
        "id"
    ]


class Decision(Strict):
    revision: int
    approve: bool


@router.post("/projects/{pid}/proposals/{key}")
def decide(pid: str, key: str, req: Decision, t: str = Depends(tenant)):
    who = named()
    if who.role == "demo":
        raise HTTPException(403, "External actions are disabled in demo mode.")
    with store.engine.connect() as c:
        p = project(c, t, pid, req.revision)
        item = p.get("proposals", {}).get(key)
        if not item or item["state"] != "pending":
            raise HTTPException(409, "Action unavailable or already handled.")
        if req.approve and who.actor == item["author"]:
            raise HTTPException(
                403, "A different authorised reviewer must approve external delivery."
            )
    if req.approve:
        bearer, ident = token(t, item["service"], item["connection"])
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        item = p["proposals"][key]
        node = p["nodes"][item["step"]]
        if req.approve and (
            node["state"] != "approved"
            or len(node["versions"]) != item["version"]
            or get(c, t, "credential", item["service"], {}).get("id") != ident
        ):
            raise HTTPException(
                409,
                "Approval or connection changed. Decline this proposal and prepare a new one.",
            )
        item.update(
            state="dispatching" if req.approve else "declined",
            reviewer=who.actor,
            decided=now(),
        )
        record(c, t, p, item["state"], key)
    if not req.approve:
        return
    try:
        status, receipt = deliver(item, bearer)
    except Exception:  # noqa: BLE001 - any unexpected failure after dispatch is ambiguous.
        status, receipt = "unknown", "Verify with provider. Do not retry."
    with store.locked(t) as c:
        p = project(c, t, pid)
        p["proposals"][key].update(state=status, receipt=receipt)
        record(c, t, p, "Delivery " + status, key)
