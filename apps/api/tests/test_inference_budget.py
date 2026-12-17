import json
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from sqlalchemy import create_engine

from monolith import inference as budget, store
from monolith.access import Principal, as_principal
from monolith.portable_investigation import InvestigationError


@pytest.fixture(autouse=True)
def config(monkeypatch, tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path}/budget.db")
    monkeypatch.setattr(store, "engine", engine)
    store.init()
    for key, value in {
        "MONOLITH_MODEL_CALLS_ENABLED": "1",
        "MONOLITH_INFERENCE_WORKFLOWS": "operations,draft",
        "MONOLITH_TEAM_AI": "1",
        "MONOLITH_VALIDATION_PRIOR_CALLS": "18",
        "MONOLITH_VALIDATION_CALL_LIMIT": "20",
        "MONOLITH_INPUT_TOKENS_PER_CALL": "2500",
        "MONOLITH_INFERENCE_BUDGET_USD": "0.006",
        "OPENAI_MODEL": "fixture",
        "OPENAI_MODEL_PRICING_JSON": json.dumps(
            {"fixture": {"input_per_million_usd": 1, "output_per_million_usd": 5}}
        ),
    }.items():
        monkeypatch.setenv(key, value)
    monkeypatch.delenv("MONOLITH_TEAM_DEMO", raising=False)
    yield
    engine.dispose()


def reserve(n=1, flow="operations"):
    return budget.Allocation(flow, n, 100, n * 100)


def test_two_workers_and_tenants_compete_for_one_batch():
    gate = Barrier(2)

    def worker(tenant):
        with as_principal(Principal(tenant, "owner", "admin")):
            hold = reserve(2, "draft")
            gate.wait()
            try:
                hold.begin(123, "fixture", 100)
            except InvestigationError:
                return False
            hold.begin(123, "fixture", 100)
            hold.close()
            return True

    with ThreadPoolExecutor(2) as workers:
        assert sorted(workers.map(worker, ["alpha", "beta"])) == [False, True]
    assert budget._totals(budget.status()) == (2, 6000)
    assert "owner" not in json.dumps(budget.status())


def test_atomic_money_without_call_pressure(monkeypatch):
    monkeypatch.setenv("MONOLITH_VALIDATION_PRIOR_CALLS", "0")
    first = reserve(2)
    i = first.begin(15, "fixture", 100)
    with pytest.raises(InvestigationError):
        reserve().begin(10, "fixture", 100)
    first.measured(i, {"input_tokens": 120, "output_tokens": 30})
    first.close()
    assert budget._totals(budget.status()) == (1, 270)
    other = reserve()
    j = other.begin(10, "fixture", 100)
    other.measured(j, {"input_tokens": -1, "output_tokens": 30})
    other.close()
    assert budget._totals(budget.status()) == (2, 3270)
    assert budget.status()["receipts"][other.id]["status"] == "held"


@pytest.mark.parametrize(
    "name,value",
    [
        ("OPENAI_MODEL_PRICING_JSON", "{}"),
        (
            "OPENAI_MODEL_PRICING_JSON",
            '{"fixture":{"input_per_million_usd":-1,"output_per_million_usd":1}}',
        ),
        ("MONOLITH_VALIDATION_PRIOR_CALLS", ""),
        ("MONOLITH_VALIDATION_PRIOR_CALLS", "20"),
        ("MONOLITH_VALIDATION_CALL_LIMIT", "21"),
        ("MONOLITH_INFERENCE_BUDGET_USD", "NaN"),
        ("MONOLITH_INFERENCE_WORKFLOWS", "expert"),
        ("MONOLITH_INFERENCE_BUDGET_USD", "0.001"),
        ("MONOLITH_MODEL_CALLS_ENABLED", "0"),
        ("MONOLITH_TEAM_DEMO", "1"),
    ],
)
def test_fail_closed(name, value, monkeypatch):
    monkeypatch.setenv(name, value)
    with pytest.raises(InvestigationError):
        reserve().begin(10, "fixture", 100)
    assert not budget.status()["receipts"]


def test_preflight_guards_and_pause():
    for args in [(2000, "fixture", 100), (1, "other", 100), (10, "fixture", 101)]:
        with pytest.raises(InvestigationError):
            reserve().begin(*args)
    hold = reserve(2)
    hold.begin(10, "fixture", 100)
    budget.pause()
    with pytest.raises(InvestigationError):
        hold.begin(10, "fixture", 100)
    hold.close()
    assert budget._totals(budget.status()) == (1, 3000)
    budget.pause(False)
    with pytest.raises(InvestigationError):
        reserve(2).begin(10, "fixture", 100)


def test_out_of_bounds_usage_stops_other_workers():
    hold = reserve()
    idx = hold.begin(1, "fixture", 100)
    hold.measured(idx, {"input_tokens": 3500, "output_tokens": 30})
    hold.close()
    assert budget.status()["blocked"]
    with pytest.raises(InvestigationError):
        reserve().begin(1, "fixture", 100)
