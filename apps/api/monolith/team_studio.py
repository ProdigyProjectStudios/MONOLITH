"""Project alternatives never update the reviewed version or its dependencies."""
import json
import re
import time
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field, TypeAdapter

from . import store, team_agents as agents
from .access import require_capability, tenant
from .team_api import creative_checks, editable
from .team_expertise import conflict, quality
from .team_site import HEX, foreground
from .team_planning import Strict
from .team_store import get, named, now, project, put, record

router = APIRouter(prefix="/api/team")
Colour = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]
Line = Annotated[str, Field(min_length=1, max_length=220, pattern=r"^[^\x00-\x1f\u2028\u2029·]+$")]


class Territory(Strict):
    style: Literal["Editorial", "Modern", "Organic"]
    typography: Literal["Serif", "Sans", "Italic"]
    photo: Literal["tide", "form", "ridge"]
    ink: Colour
    paper: Colour
    accent: Colour
    voice: Line
    positioning: Line
    headline: str = Field(max_length=140, pattern=r"^[^\x00-\x1f\u2028\u2029·]*$")


class Alternative(Strict):
    revision: int
    step: Literal["brand", "creative", "copy", "seo"]
    page: int = Field(default=0, ge=0)
    concept: Territory | None = None
    wording: str = Field(default="", max_length=16000)
    explore: Literal["", "Closer to brief", "Distinctive", "More concise", "More persuasive"] = ""
    selection: str = Field(default="", max_length=1500)


def wording(value, seo):
    if not isinstance(value, str) or not value.strip() or len(value) > 16000:
        raise ValueError
    if len((value + ".").splitlines()) != 1 or "\x00" in value:
        raise ValueError
    if seo and (value.count("|") != 1 or not all(s.strip() for s in value.split("|"))):
        raise ValueError
    return value.strip()


def candidates(raw, visual, req, line):
    values = json.loads(raw)
    if not isinstance(values, list) or len(values) != 3:
        raise ValueError
    if visual:
        boards = TypeAdapter(list[Territory]).validate_python(values, strict=True)
        if len({board.style for board in boards}) != 3:
            raise ValueError
        return [board.model_dump() for board in boards]
    options = []
    for value in values:
        if req.selection:
            value = line.replace(req.selection, wording(value, False), 1)
        options.append(wording(value, req.step == "seo"))
    if len(set(options)) != 3 or line in options:
        raise ValueError
    return options


def check_option(p, req, version, value):
    """Evaluate the proposed edit with its surrounding draft, without saving a version."""
    step = req.step
    if isinstance(value, dict):
        if (foreground(value["ink"]) == foreground(value["paper"])
                or len({value[k].casefold() for k in ("ink", "paper", "accent")}) < 3):
            raise ValueError
        base = re.sub(r"^Visual direction · .*$", "", version["text"], flags=re.M).rstrip()
        if step == "creative":
            base = re.sub(HEX, value["ink"], base, count=1)
        spec = (
            "{style} direction · {ink} primary · {paper} background · {accent} accent"
            " · {typography} / Sans · {voice} · Positioning · {positioning}"
        ).format(**value)
        if value["headline"].strip():
            spec += " · Headline · " + value["headline"].strip()
        text = base + "\nVisual direction · " + spec
    else:
        lines = version["text"].splitlines()
        lines[req.page] = value
        text = "\n".join(lines)
    checks = quality(p, step, text, None)
    if brief := version.get("creative_brief"):
        checks.extend(creative_checks(step, text, brief))
    if any(check["rule"] and not check["passed"] for check in checks):
        raise ValueError


def save(c, t, p, req, values):
    key = req.step
    node = p["nodes"][key]
    library = node.setdefault("alternatives", [])
    for value in values:
        if any(x["page"] == req.page and x["value"] == value for x in library):
            continue
        library.append({
            "id": uuid.uuid4().hex, "at": now(), "actor": named().actor,
            "version": len(node["versions"]), "page": req.page,
            "origin": req.explore or "Studio", "value": value,
        })
    # Keep only the latest 30 per stage and page in the active library.
    current = [x for x in library if x["page"] == req.page]
    if len(current) > 30:
        for item in current[:-30]:
            put(c, t, "archived-option", item["id"], {"project":p["id"],"step":key, **item})
            library.remove(item)
    record(c, t, p, "Alternatives saved", f"{key} v{len(node['versions'])}")


@router.post("/projects/{pid}/alternatives")
async def alternatives(pid: str, req: Alternative, t: str = Depends(tenant)):
    named()
    visual = req.step in {"brand", "creative"}
    if req.explore:
        require_capability("models:run")
        if not agents.model_available():
            raise HTTPException(409, "Provider disabled.")
        if req.wording or req.concept:
            raise HTTPException(422, "Use only the saved draft for exploration.")
    with store.locked(t) as c:
        p = project(c, t, pid, req.revision)
        editable(p)
        node = p["nodes"][req.step]
        if node["state"] not in ("review", "approved", "rejected"):
            raise HTTPException(409, "Open a current draft before saving options.")
        if req.page >= len(p["pages"]) or (visual and req.page):
            raise HTTPException(422, "Unknown page.")
        version = node["versions"][-1]
        line = version["text"] if visual else version["text"].splitlines()[req.page]
        if not req.explore:
            if req.selection or visual != bool(req.concept) or visual == bool(req.wording):
                raise HTTPException(422, "Supply one concept or one page.")
            try:
                value = req.concept.model_dump() if visual else wording(req.wording, req.step == "seo")
            except ValueError:
                raise HTTPException(422, "Check the page and title separator.") from None
            return save(c, t, p, req, [value])
        if req.selection and (req.step != "copy" or line.count(req.selection) != 1):
            raise HTTPException(422, "Choose a unique passage in the saved copy.")
        if warning := conflict(p, req.step, version.get("creative_brief")):
            raise HTTPException(409, warning)
        lock = pid + "/" + req.step
        if get(c, t, "explore", lock, {}).get("until", 0) > time.time():
            raise HTTPException(409, "Exploration is already running for this stage.")
        claim = uuid.uuid4().hex
        put(c, t, "explore", lock, {"id":claim, "until":time.time() + 120})
        record(c, t, p, "Exploration started", req.step)
        revision = p["revision"]
        inputs = {
            **agents.context(p, req.step), "draft": line, "focus": req.explore,
            "creative_brief": version.get("creative_brief"),
            "page": None if visual else p["pages"][req.page], "selection":req.selection,
        }
        if req.step == "brand" and p["sources"].get("brief"):
            inputs["unapproved_intake"] = p["sources"]["brief"][-1]["text"][:3000]
        if visual:
            inputs["territory_schema"] = Territory.model_json_schema()
    task = (
        "Propose three different options within the approved facts, voice, creative brief "
        "and reviewed guidance. Return only a JSON array, no markdown. "
    )
    if visual:
        task += ("One object per style following territory_schema. Give each a distinct "
                 "positioning hypothesis, colour palette, type pairing, photo study and headline.")
    elif req.selection:
        task += "Three strings replacing only the selected passage. Keep the surrounding meaning."
    else:
        task += "Three single-line strings for this page. " + agents.INSTRUCTIONS[req.step]
    try:
        raw = await agents.AgentProvider("alternatives").complete(req.step, inputs, task)
        values = candidates(raw, visual, req, line)
        for value in values:
            check_option(p, req, version, value)
    except Exception:  # Provider output and details stay out of error messages.
        values = []
    with store.locked(t) as c:
        p = project(c, t, pid)
        lease = get(c, t, "explore", lock, {})
        if lease.get("id") != claim:
            raise HTTPException(409, "Exploration replaced.")
        put(c, t, "explore", lock, {})
        if p["revision"] != revision or lease["until"] < time.time():
            record(c, t, p, "Exploration discarded", req.step)
            reason = "Draft context changed. Refresh the project before exploring again."
        elif not values:
            record(c, t, p, "Exploration failed", req.step)
            reason = "Could not validate all three options. Check the brief, approved standards and format before retrying."
        else:
            return save(c, t, p, req, values)
    raise HTTPException(409, reason)
