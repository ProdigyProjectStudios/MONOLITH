"""Synthetic v1 decision checks. Referenced integration tests run in the full API suite."""

import json
from pathlib import Path

import pytest

from monolith.discovery import decision_basis, discover
from monolith.solutions import Inputs, forecast
from monolith.team_expertise import conflict
from monolith.team_studio import Alternative, check_option

cases = json.loads(
    (Path(__file__).parent / "fixtures/interventions-v1.json").read_text()
)


@pytest.mark.parametrize(
    "row", [row for row in cases if "test" not in row], ids=lambda r: r["case"]
)
def test_synthetic_decision(row):
    if "expect" in row:
        s = discover({}, 30, "finance")["signals"][0]
        s.update(
            cases=row["observations"],
            repeats=row["repeats"],
            ties=row["ties"],
            p90=s["median"],
        )
        assert row["expect"] in decision_basis(s)["priority"]
    elif "minutes" in row:
        a = Inputs(
            volume=500,
            coverage=100,
            adoption=100,
            rate=75,
            cash=100,
            errors=0,
            loss=0,
            minutes=row["minutes"],
            operations=0,
            model=0,
            maintenance=0,
            build=1,
        )
        assert forecast(a)["cash"] == 0
        with pytest.raises(ValueError):
            Inputs(**a.model_dump(), elapsed=row["elapsed"])
    else:
        p = {"pages": ["Home", "Contact"]}
        req = Alternative(step="copy", revision=3, page=0)
        v = {
            "text": "Intro\nAsk us",
            "creative_brief": {
                "include": "Ask us",
                "exclude": row["exclude"],
                "max_words": 10,
            },
        }
        check_option(p, req, v, "Find your team")
        for value in (row["copy"], "word " * 11):
            with pytest.raises(ValueError):
                check_option(p, req, v, value)
        with pytest.raises(ValueError):
            check_option(p, req.model_copy(update={"page": 1}), v, "Contact us")


def test_only_current_approved_constraints_can_conflict():
    rule = dict(
        step="copy",
        kind="standard",
        targets=["copy"],
        status="approved",
        rule="each",
        value="Call our team",
    )
    p = {"knowledge": [rule]}
    assert conflict(p, "copy", {"exclude": "CALL", "include": ""})
    assert not conflict(p, "brand", {"exclude": "CALL", "include": ""})
    other = dict(rule, rule="exclude", value="call", status="retired")
    p["knowledge"].append(other)
    assert not conflict(p, "copy")
    other.update(status="approved")
    assert conflict(p, "copy")


def test_visual_options_check_approved_wording_and_palette():
    req = Alternative(step="brand", revision=2)
    p = {
        "knowledge": [
            dict(
                step="brand",
                kind="standard",
                targets=["brand"],
                status="approved",
                rule="exclude",
                value="guarantee",
                text="Avoid unsupported claims",
                id="a1",
            )
        ]
    }
    board = dict(
        style="Modern",
        typography="Sans",
        ink="#000000",
        paper="#FFFFFF",
        accent="#B3D562",
        voice="Warm",
        positioning="Speak to small teams",
        headline="Find your team",
    )
    version = {"text": "Voice · Warm"}
    check_option(p, req, version, board)
    for change in ({"headline": "Guaranteed results"}, {"paper": "#111111"}):
        with pytest.raises(ValueError):
            check_option(p, req, version, dict(board, **change))
