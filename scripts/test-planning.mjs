import { test } from "node:test";
import assert from "node:assert/strict";
import { calendar, matches, workday } from "../apps/web/lib/capacity.ts";
import { csvReport, reportRows } from "../apps/web/lib/commercialReport.ts";

test("Capacity dates advance in UTC across the weekend and year boundary", () => {
  assert.equal(workday("2027-01-01", 1), "2027-01-04");
  assert.equal(workday("2026-12-30", 5), "2027-01-06");
});
test("Only active slots use capacity. Split tasks and shared days retain project identity", () => {
  const projects = [{ id: "a" }, { id: "b" }];
  const plans = {
    a: {
      tasks: [
        {
          owner: "Sam",
          step: "copy",
          hours: 4,
          slots: [
            [0, 1],
            [2, 3],
          ],
        },
        { owner: "Reviewer", hours: 0, slots: [] },
      ],
    },
    b: { tasks: [{ owner: "Sam", step: "brand", hours: 2, slots: [[2, 2]] }] },
  };
  const grid = calendar(projects, { plans });
  assert.equal(grid.end, 2);
  assert.deepEqual(grid.get("Sam", 1), []);
  assert.deepEqual(
    grid.get("Sam", 2).map((b) => [b.project.id, b.hours]),
    [
      ["a", 3],
      ["b", 2],
    ],
  );
  assert.deepEqual(grid.get("Reviewer", 0), []);
});
test("Trials expire on project, pool or weekday changes", () => {
  const team = {
    capacity: { revision: 1 },
    schedule: { origin: "2027-01-04" },
    projects: [{ id: "a", revision: 2 }],
  };
  const result = {
    capacity: 1,
    projects: { a: { revision: 2 } },
    schedule: { origin: "2027-01-04", plans: { a: {} } },
  };
  assert.ok(matches(team, result));
  assert.ok(!matches(team, { ...result, capacity: 2 }));
  assert.ok(!matches(team, { ...result, projects: { a: { revision: 3 } } }));
  assert.ok(
    !matches(team, {
      ...result,
      schedule: { ...result.schedule, origin: "2027-01-05" },
    }),
  );
});
test("Reports preserve zero, separate forecasts from actuals and neutralise spreadsheet formulas", () => {
  const p = {
    name: ' =SUM(2,3)"',
    budget: { baseline: { Content: 3 }, fee: 0, extras: 5 },
    commercial: {
      forecast: {
        cost: 35,
        profit: -35,
        margin: null,
        delivery_reduction: null,
      },
      actual: null,
      rows: [
        {
          department: "Content",
          projected: 3,
          logged: 1,
          rate: 10,
          forecast_saved: 0,
          actual_saved: null,
        },
      ],
    },
  };
  assert.equal(reportRows(p, false).labour, 30);
  assert.equal(reportRows(p, true), null);
  assert.equal(csvReport([p], true).includes("SUM"), false);
  const forecast = csvReport([p], false);
  assert.ok(forecast.includes('"\' =SUM(2,3)"""'));
  assert.ok(forecast.includes(",0,5,35,-35,,"));
  p.closed = { revenue: 100, extras: 6 };
  p.commercial.actual = {
    cost: 16,
    profit: 84,
    margin: 84,
    delivery_reduction: null,
  };
  const actual = reportRows(p, true);
  assert.equal(actual.rows[0].base, null);
  assert.equal(actual.rows[0].amount, 10);
  assert.equal(actual.revenue, 100);
});
