import assert from "node:assert/strict";
import { test } from "node:test";
import {
  affected,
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
