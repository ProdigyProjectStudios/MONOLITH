import test from "node:test";
import assert from "node:assert/strict";
import {
  byPriority,
  effort,
  extraHours,
  firstLossHour,
  portfolioMetrics,
} from "../apps/web/lib/decisionMetrics.ts";

function project(fee = 3850, delivery_reduction = -120) {
  const cost = 2660;
  return {
    budget: { fee },
    commercial: {
      forecast: {
        cost,
        delivery_reduction,
        profit: fee == null ? null : fee - cost,
      },
      rows: [
        { department: "Content", rate: 60, forecast_saved: -1 },
        { department: "Design", rate: 75, forecast_saved: 4 },
        { department: "Free", rate: 0, forecast_saved: 0 },
      ],
    },
  };
}

test("Overruns are gross, hours and profit are net, partial coverage stays visible", () => {
  const partial = project(null, null);
  partial.commercial.rows[0].forecast_saved = null;
  assert.equal(effort(partial), null);
  const projects = [project(), project(2560, 280), partial];
  assert.deepEqual(portfolioMetrics(projects), {
    cost: { value: 120, count: 2, over: 1 },
    effort: { value: 6, count: 2 },
    profit: { value: 1090, count: 2, losses: 1 },
  });
  assert.equal(portfolioMetrics([partial]).cost.value, null);
  assert.equal(portfolioMetrics([partial]).profit.value, null);
  assert.equal(portfolioMetrics([project(2660, 0)]).profit.value, 0);
  assert.equal(portfolioMetrics([project(2660, 0)]).cost.value, 0);
});

test("Rank by largest overrun, lowest profit or largest reduction, missing data last", () => {
  const a = project(),
    b = project(100, 50),
    c = project(null, null);
  b.commercial.rows[0].forecast_saved = 5;
  c.commercial.rows = [];
  const list = [c, a, b];
  assert.deepEqual(byPriority(list, "cost"), [a, b, c]);
  assert.deepEqual(byPriority(list, "profit"), [b, a, c]);
  assert.deepEqual(byPriority(list, "effort"), [b, a, c]);
  assert.deepEqual(list, [c, a, b]);
});

test("An extra hour beyond break-even causes a loss only in the simulation", () => {
  const p = project(),
    initial = structuredClone(p);
  assert.equal(firstLossHour(p, "Content", 40), 20);
  assert.equal(firstLossHour(p, "Content", 19), null);
  assert.equal(firstLossHour(p, "Design", 40), 16);
  assert.equal(firstLossHour(project(3860), "Content", 40), 21);
  assert.equal(firstLossHour(project(100), "Content", 40), 0);
  assert.deepEqual(extraHours(p, "Content", 20), {
    added: 1200,
    cost: 3860,
    profit: -10,
    margin: -0.3,
  });
  assert.deepEqual(p, initial);
});

test("No invented margins or rate assumptions", () => {
  assert.equal(extraHours(project(null), "Content", 20).profit, null);
  assert.equal(extraHours(project(0), "Content", 20).margin, null);
  assert.equal(extraHours(project(), "Free", 20).added, 0);
  assert.equal(firstLossHour(project(), "Free", 40), null);
  assert.equal(extraHours(project(), "Missing", 1), null);
  assert.equal(extraHours(project(), "Design", -1), null);
  assert.equal(firstLossHour(project(null), "Design", 40), null);
});
