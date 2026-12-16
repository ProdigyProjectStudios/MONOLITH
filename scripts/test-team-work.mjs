import assert from "node:assert/strict";
import { test } from "node:test";
import {
  affected,
  handoffs,
  handoffFlow,
  nextStep,
  specialistContext,
  work,
  writeTarget,
} from "../apps/web/lib/teamWork.ts";

function fixture() {
  const steps = {
    brand: ["Brand system", "Design", 3, []],
    position: ["Positioning", "Strategy", 3, ["brand"]],
    seo: ["Search strategy", "Content", 3, []],
    copy: ["Page copy", "Content", 5, ["position", "seo"]],
    build: ["Website production", "Production", 8, ["copy"]],
  };
  const nodes = Object.fromEntries(
    Object.entries(steps).map(([key, [, , , deps]]) => [
      key,
      {
        state: "approved",
        versions: [
          {
            decision: "approved",
            text: key + " signed",
            version: 1,
            reviewer: "Robin",
            inputs: Object.fromEntries(deps.map((k) => [k, 1])),
          },
        ],
      },
    ]),
  );
  const p = {
    id: "fir",
    nodes,
    revision: 17,
    sources: { brief: [{ version: 1, text: "Uploaded source" }] },
  };
  const team = {
    projects: [p],
    identity: { actor: "Morgan", permissions: ["sources:write"] },
    tenant: "studio",
    steps,
    schedule: { plans: { fir: { tasks: [] } } },
  };
  return { team, p, nodes };
}

test("Brief follows approved versions, keeping source material separate", () => {
  const { team, p, nodes } = fixture();
  const context = () => specialistContext(team, p, "copy");
  assert.deepEqual(
    context().approved.map((x) => x.step),
    ["position", "brand", "seo"],
  );
  assert.equal(context().sources[0].source.text, "Uploaded source");
  assert.equal(context().project, p.id);
  assert.equal(context().tenant, team.tenant);
  nodes.brand.versions.push({
    ...nodes.brand.versions[0],
    version: 2,
    text: "Newer brand",
  });
  nodes.seo.state = "rejected";
  nodes.position.versions[0].decision = "superseded";
  assert.deepEqual(context().approved, []);
  nodes.position.versions[0].decision = "approved";
  assert.deepEqual(
    context().approved.map((x) => x.text),
    ["position signed"],
  );
  assert.deepEqual(affected(team, p, "position"), [
    "Page copy",
    "Website production",
  ]);
});

test("Role and assignment change the suggested work without granting access", () => {
  const { team, p, nodes } = fixture();
  nodes.brand.state = "review";
  nodes.position.state = "pending";
  nodes.seo = { state: "pending", ready: true, assignee: "Morgan" };
  assert.equal(nextStep(team, p).key, "seo");
  assert.equal(work(team, p, "brand").action, "Inspect");
  assert.equal(work(team, p, "position").blockers[0].key, "brand");
  team.identity.permissions = ["decisions:approve"];
  assert.equal(nextStep(team, p).key, "brand");
  assert.equal(work(team, p, "brand").action, "Review");
  assert.equal(work(team, p, "seo").action, "Open");
});

test("Project links retain unrelated parameters and clear obsolete filters", () => {
  const url = new URL(
    "https://example.invalid/?agency=team&queue=Mine&specialty=SEO#agency-operations",
  );
  writeTarget(url, { project: "fir", view: "Execution", step: "copy" });
  assert.equal(url.search, "?agency=team&view=Execution&project=fir&step=copy");
  writeTarget(url);
  assert.equal(url.search, "?agency=team");
  assert.equal(url.hash, "#agency-operations");
});

test("Handoffs link to missing inputs and preserve the dependent project", () => {
  const { team, p, nodes } = fixture();
  nodes.position.state = "pending";
  nodes.seo.state = "pending";
  nodes.copy.state = "pending";
  const incoming = handoffs(team, work(team, p, "copy"));
  assert.equal(incoming.incoming, true);
  assert.deepEqual(
    incoming.links.map((x) => x.key),
    ["position", "seo"],
  );
  const dependent = handoffs(team, work(team, p, "position"));
  assert.equal(dependent.incoming, false);
  assert.deepEqual(
    dependent.links.map((x) => x.key),
    ["copy"],
  );
  team.steps.launch = ["Release", "Delivery", 1, ["build"]];
  nodes.launch = { state: "review", versions: [] };
  const second = {
    ...p,
    id: "oak",
    after: p.id,
    nodes: { ...nodes, build: { state: "pending", versions: [] } },
  };
  team.projects.push(second);
  team.schedule.plans.oak = { tasks: [] };
  assert.equal(
    handoffs(team, work(team, p, "launch")).links[0].target.project,
    "oak",
  );
  assert.deepEqual(
    handoffs(team, work(team, second, "build")).links.map((x) => [
      x.target.project,
      x.target.step,
    ]),
    [
      ["oak", "copy"],
      ["fir", "launch"],
    ],
  );
});

test("Scoped queues preserve unrelated URL state and clear on exit", () => {
  const url = new URL("https://example.invalid/?agency=team");
  writeTarget(url, {
    view: "My Work",
    project: "fir",
    workScope: "project",
    queue: "Reviews",
  });
  assert.equal(url.searchParams.get("workScope"), "project");
  writeTarget(url, { view: "Execution", project: "fir", step: "copy" });
  assert.equal(url.searchParams.has("workScope"), false);
  assert.equal(url.searchParams.get("agency"), "team");
});

test("Only a final outstanding approval clears an immediate dependency", () => {
  const { team, p, nodes } = fixture();
  nodes.position.state = "review";
  nodes.copy.state = "pending";
  nodes.seo.state = "rejected";
  const position = () => handoffFlow(team, work(team, p, "position"));
  assert.deepEqual(position().clears, []);
  assert.deepEqual(
    position()
      .remaining(position().outputs[0])
      .map((b) => b.key),
    ["seo"],
  );
  nodes.seo.state = "approved";
  assert.deepEqual(
    position().clears.map((x) => x.key),
    ["copy"],
  );
  nodes.position.state = "ready";
  assert.deepEqual(position().clears, []);
});
test("A predecessor launch counts independently for each project's build", () => {
  const { team, p, nodes } = fixture();
  team.steps.launch = ["Release", "Delivery", 1, ["build"]];
  nodes.launch = { state: "review", versions: [] };
  for (const id of ["ash", "oak"]) {
    team.projects.push({
      ...p,
      id,
      after: p.id,
      nodes: {
        ...nodes,
        build: { state: "pending", versions: [] },
        copy: { state: id === "ash" ? "review" : "approved", versions: [] },
      },
    });
    team.schedule.plans[id] = { tasks: [] };
  }
  const route = handoffFlow(team, work(team, p, "launch"));
  assert.deepEqual(
    route.clears.map((w) => w.target.project),
    ["oak"],
  );
  const inputs = handoffFlow(
    team,
    work(team, team.projects[2], "build"),
  ).inputs;
  assert.deepEqual(
    inputs.map((x) => x.target.project),
    ["oak", "fir"],
  );
  assert.equal(inputs[1].target.step, "launch");
});
