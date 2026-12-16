import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { readFileSync } from "node:fs";

// Resolve the application's extensionless TypeScript import under Node.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(
      ["./portfolio", "./domains"].includes(specifier)
        ? specifier + ".ts"
        : specifier,
      context,
    );
  },
});
const {
  graph,
  teamSummary,
  execute,
  fresh,
  ids,
  forecast,
  launchChecks,
  storageKey,
  workDate,
} = await import("../apps/web/lib/agency.ts");
const { projects, discover, evidenceState, workspaceSignals } = await import(
  "../apps/web/lib/portfolio.ts"
);
hooks.deregister();
const p = projects[0];
function decide(run, id, type = "approve", text) {
  return execute(run, {
    type,
    id,
    version: run.versions[id].version,
    text,
    checks: launchChecks.map(() => true),
  });
}
async function advance(r, until) {
  for (const id of ids) {
    if (id === until) return r;
    if (r.versions[id]?.status !== "approved") r = await decide(r, id);
  }
  return r;
}
test("Source fields, recorded wait and Northstar throughput", () => {
  assert.equal(discover(p).pages.length, 7);
  assert.equal(discover(p).wait, 48);
  assert.equal(discover(p).owner, "Maya Reed");
  assert.equal(evidenceState(p).report.links.length, 4);
  const state = JSON.parse(readFileSync("apps/web/public/demo.json", "utf8"));
  const signals = workspaceSignals(state, []);
  assert.equal(
    signals.trend.reduce((a, b) => a + b),
    state.report.cases,
  );
  assert.equal(signals.finished, 0);
  assert.equal(signals.scenario, true);
});
test("Working dates, cost, failures and labour exclude waiting", async () => {
  assert.equal(workDate(40), "2026-09-11");
  assert.equal(workDate(41), "2026-09-14");
  const run = fresh(p),
    v = forecast(run);
  assert.equal(v.active, 87);
  assert.equal(v.cost, 6525);
  assert.equal(v.exposure, 125);
  assert.equal(v.late, 1);
  assert.equal(v.waiting, 40);
  // A single active lane can still work while the cost gate waits.
  assert.equal(forecast(run, true).elapsed, 87 + 4 * 16);
  assert.ok(v.elapsed < forecast(run, true).elapsed);
  assert.ok(v.weekOne <= v.capacity);
  assert.equal(
    forecast({ ...run, settings: { ...run.settings, window: 40 } }).cost,
    v.cost,
  );
  assert.equal(
    forecast({ ...run, settings: { ...run.settings, failure: 2, rate: 30 } })
      .cost,
    (87 + 8) * 30,
  );
  assert.equal(
    forecast({ ...run, settings: { ...run.settings, parallel: 1 } }).elapsed,
    forecast({ ...run, settings: { ...run.settings, staff: 1 } }).elapsed,
  );
  await assert.rejects(
    execute(run, {
      type: "settings",
      settings: { ...run.settings, staff: -1 },
    }),
  );
});
test("Rejection, retry, join readiness, idempotency, history and reload", async () => {
  let r = await execute(fresh(p), { type: "start", failNext: "map" });
  assert.equal(r, await execute(r, { type: "start" }));
  assert.deepEqual(Object.keys(r.versions), ["scope"]);
  await assert.rejects(execute(r, { type: "approve", id: "cost", version: 1 }));
  r = await decide(r, "scope", "reject", "Clarify audience");
  await assert.rejects(decide(r, "scope"));
  r = await decide(
    r,
    "scope",
    "edit",
    r.versions.scope.body + "\nFamilies in York.",
  );
  await assert.rejects(
    execute(r, { type: "approve", id: "scope", version: 1 }),
  );
  r = await decide(r, "scope");
  assert.equal(await decide(r, "scope"), r);
  assert.equal(r.versions.map.status, "failed");
  assert.equal(r.versions.position.status, "draft");
  assert.equal(r.versions.technical, undefined);
  assert.equal(r.log.at(-1).batch, r.log.at(-2).batch);
  r = await decide(JSON.parse(JSON.stringify(r)), "map", "retry");
  assert.equal(r.versions.map.attempt, 2);
  assert.equal(r.versions.map.status, "draft");
  assert.equal(r.log.filter((e) => e.event === "Failed").length, 1);
  r = await advance(r, "launch");
  await assert.rejects(
    execute(r, {
      type: "approve",
      id: "launch",
      version: r.versions.launch.version,
    }),
  );
  r = await decide(r, "launch");
  assert.ok(ids.every((id) => r.versions[id].status === "approved"));
  const receipts = r.log.flatMap((e) => (e.receipt ? [e.receipt] : []));
  assert.equal(new Set(receipts.map((e) => e.key)).size, ids.length);
  assert.deepEqual(
    new Set(receipts.map((e) => e.adapter)),
    new Set(["Drive", "Gmail", "Asana"]),
  );
  assert.ok(receipts.every((e) => e.externalActionPerformed === false));
  assert.equal(
    receipts.find((e) => e.adapter === "Asana").tasks.length,
    ids.length,
  );
  assert.equal(
    receipts.find((e) => e.adapter === "Gmail").draftFor,
    "Ellis Vale",
  );
  assert.equal(r.versions.launch.checks.length, launchChecks.length);
  assert.match(r.versions.position.digest, /^[0-9a-f]{64}$/);
});
test("Change positioning after sign-off, retain independent work and reprice", async () => {
  let r = await advance(await execute(fresh(p), { type: "start" }));
  const before = forecast(r),
    old = structuredClone(r.versions);
  r = await decide(
    r,
    "position",
    "edit",
    "An independent perspective for families.",
  );
  for (const id of ["scope", "map", "technical"])
    assert.deepEqual(r.versions[id], old[id]);
  for (const id of ["creative", "seo", "copy", "mail", "launch"])
    assert.equal(r.versions[id].status, "stale");
  assert.equal(r.versions.cost.status, "draft");
  assert.equal(forecast(r).elapsed, before.elapsed + 4);
  assert.equal(forecast(r).cost, before.cost + 300);
  await assert.rejects(decide(r, "launch"));
  r = await advance(r);
  assert.match(r.versions.copy.body, /independent perspective/);
  assert.equal(r.versions.seo.inputs.position, 2);
  assert.equal(r.versions.launch.status, "approved");
  for (let i = 0; i < 2; i++)
    r = await advance(
      await decide(r, "position", "edit", "Clarified version " + i),
    );
  assert.match(r.versions.cost.body, /Extra client authorisation · £300/);
  r = await execute(r, {
    type: "settings",
    settings: { ...r.settings, window: 5 },
  });
  assert.equal(r.versions.qa.status, "approved");
  assert.equal(r.versions.schedule.status, "draft");
  assert.equal(r.versions.launch.status, "stale");
});
test("Tenant, actor, project isolation", async () => {
  const keys = [
    ["a", "b", "c"],
    ["a", "d", "c"],
    ["b", "a", "c"],
    ["a", "b", "d"],
  ];
  assert.equal(new Set(keys.map((k) => storageKey(...k))).size, keys.length);
  for (const project of projects) {
    const r = await advance(await execute(fresh(project), { type: "start" }));
    assert.equal(r.versions.launch.status, "approved");
    assert.ok(r.versions.scope.body.includes(project.client));
    assert.ok(
      projects.every(
        (other) =>
          other === project || !JSON.stringify(r).includes(other.client),
      ),
    );
  }
});
test("QA fails closed on missing copy, stops retries and recovers on an upstream edit", async () => {
  let r = await advance(await execute(fresh(p), { type: "start" }), "copy");
  const original = r.versions.copy.body;
  r = await decide(
    r,
    "copy",
    "edit",
    original.replaceAll("Family law", "Advice"),
  );
  r = await advance(r, "qa");
  assert.match(r.versions.qa.reason, /Family law/);
  assert.equal(r.versions.mail, undefined);
  r = await decide(r, "qa", "retry");
  r = await decide(r, "qa", "retry");
  assert.equal(r.versions.qa.attempt, 3);
  await assert.rejects(decide(r, "qa", "retry"));
  r = await decide(r, "copy", "edit", original);
  r = await advance(r);
  assert.equal(r.versions.qa.attempt, 1);
  assert.equal(r.versions.launch.status, "approved");
});
test("Missing inputs do not become zero delays or proceed to scope approval", async () => {
  const incomplete = { ...p, brand: {}, records: [] };
  assert.equal(discover(incomplete).wait, null);
  const r = await execute(fresh(incomplete), { type: "start" });
  assert.equal(r.versions.scope.status, "failed");
  await assert.rejects(decide(r, "scope"));
});
test("Every scheduled join respects prerequisites, owners and concurrent staff", () => {
  for (const staff of [1, 2, 4])
    for (const parallel of [1, 2, 5])
      for (const window of [0, 8, 40]) {
        const r = fresh(p);
        Object.assign(r.settings, { staff, parallel, window });
        const { rows, elapsed } = forecast(r),
          steps = graph(p);
        for (const row of rows)
          for (const dep of steps[row.id].deps) {
            assert.ok(row.start >= rows.find((other) => other.id === dep).end);
          }
        for (let hour = 0; hour < elapsed; hour++) {
          const working = rows.filter(
            (row) => row.start <= hour && hour < row.start + row.hours,
          );
          assert.ok(working.length <= Math.min(staff, parallel));
          assert.equal(
            new Set(working.map((row) => steps[row.id].owner)).size,
            working.length,
          );
        }
      }
  const team = teamSummary(projects.map(fresh));
  assert.equal(team.late, 1);
  assert.equal(team.exposure, 125);
});
test("Optional local drafting stays human-gated and errors preserve the draft", async () => {
  let r = await advance(await execute(fresh(p), { type: "start" }), "position");
  const cmd = { type: "suggest", id: "position", version: 1 };
  await assert.rejects(execute(r, cmd));
  await assert.rejects(execute(r, { ...cmd, id: "cost" }, async () => ({})));
  const original = r.versions.position.body;
  r = await execute(r, cmd, async () => {
    throw Error("Unavailable");
  });
  assert.equal(r.versions.position.body, original);
  assert.ok(r.versions.position.suggestionFailed);
  r = await execute(r, cmd, async () => ({
    text: "Fictional suggestion",
    model: "local",
    calls: 1,
  }));
  assert.equal(r.versions.position.status, "draft");
  assert.equal(r.versions.position.version, 2);
  assert.equal(r.versions.creative, undefined);
  assert.equal(r.log.at(-1).record.suggestion.model, "local");
});
