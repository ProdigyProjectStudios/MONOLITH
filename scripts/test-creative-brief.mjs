/** Test the single-draft UI against synthetic responses. All team writes intercepted. */
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3000";
const team = await (await fetch(origin + "/api/team")).json();
assert.equal(team.identity.role, "demo");
const p = team.projects.find(
  (x) => x.nodes.brand.ready && x.nodes.brand.state === "pending",
);
assert.ok(p, "A seeded demo with pending Brand system work is required");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 900 },
  });
  const attempted = [],
    errors = [];
  let mock = false;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/team" && req.method() === "GET") {
      return route.fulfill({
        json: mock
          ? { ...team, ai: true, identity: { ...team.identity, role: "admin" } }
          : team,
      });
    }
    if (url.pathname.startsWith("/api/team") && req.method() !== "GET") {
      attempted.push([url.pathname, req.postDataJSON()]);
      return route.fulfill({ json: { steps: ["brand"] } });
    }
    return route.continue();
  });
  await page.goto(
    origin +
      "/?agency=team&view=Execution&project=" +
      p.id +
      "&step=brand#agency-operations",
  );
  const trigger = page.getByText("Direct one model draft", { exact: true });
  await page
    .getByRole("button", { name: "Prepare Brand system", exact: true })
    .waitFor();
  assert.equal(await trigger.count(), 0);
  mock = true;
  await page.reload();
  await trigger.click();
  await page.getByLabel("Creative freedom").selectOption("Exploratory");
  await page.getByLabel("Include at least once").fill("Independent advice");
  await page.getByLabel("Avoid throughout").fill("advice");
  const generate = page.getByRole("button", {
    name: "Generate Brand system only",
  });
  assert.ok(await generate.isDisabled());
  await page.getByLabel("Avoid throughout").fill("guarantee");
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await generate.click();
  assert.deepEqual(attempted, []);
  page.once("dialog", (dialog) => dialog.accept());
  await generate.click();
  await page
    .getByText(/Run finished/)
    .first()
    .waitFor();
  assert.equal(attempted.length, 1);
  const [route, body] = attempted[0];
  assert.equal(route, "/api/team/projects/" + p.id + "/run");
  assert.equal(body.step, "brand");
  assert.equal(body.provider, "agent");
  assert.equal(body.creative_brief.latitude, "Exploratory");
  assert.equal(body.creative_brief.include, "Independent advice");
  assert.equal(body.creative_brief.exclude, "guarantee");
  assert.deepEqual(errors, []);
  console.log(
    "Demo hidden, mock admin mobile controls, conflict, cancel and single stage submission passed.",
  );
} finally {
  await browser.close();
}
