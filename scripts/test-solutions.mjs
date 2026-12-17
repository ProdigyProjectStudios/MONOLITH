import test from "node:test";
import assert from "node:assert/strict";
import {
  forecast,
  scenario,
  sensitivity,
  recommendation,
} from "../apps/web/lib/solutions.ts";
const a = {
  volume: 1200,
  minutes: 10,
  rate: 60,
  coverage: 80,
  adoption: 50,
  cash: 25,
  errors: 5,
  loss: 20,
  build: 870,
  operations: 300,
  maintenance: 60,
  model: 30,
};
test("Capacity, cash and one-off costs reconcile with the server fixture", () => {
  assert.deepEqual(forecast(a), {
    hours: 80,
    capacity: 4800,
    avoided: 480,
    cash: 1680,
    annual: 390,
    net: 1290,
    payback: (870 / 1290) * 12,
    years: [-870, 420, 1710, 3000, 4290, 5580],
  });
  assert.equal(sensitivity(a, -60).payback, null);
  assert.equal(sensitivity(a, 100).hours, 160);
  assert.equal(forecast({ ...a, cash: 0, loss: 0 }).net, -390);
});
test("Imported records have no assumed savings", () => {
  assert.equal(forecast(scenario(234, 7, false)).cash, 0);
  assert.equal(recommendation({ cases: 2, tags: ["Review"] }).index, 0);
  assert.equal(recommendation({ cases: 50, tags: ["Review"] }).index, 1);
});
