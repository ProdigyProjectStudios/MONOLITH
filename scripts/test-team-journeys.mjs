import { chooseView, teamTrigger, teamViews } from "./team-menu.mjs";
/** Synthetic identities and disposable loopback database only. See HANDOVER.md. */
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const dir = await mkdtemp(path.join(tmpdir(), "team-journeys-"));
const api = spawn(
  process.env.MONOLITH_TEST_PYTHON || "apps/api/.venv/bin/python",
  ["scripts/preview-team.py"],
  {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      CHROMIUM_PATH: process.env.CHROMIUM_PATH,
      PORT: "0",
      MONOLITH_ENV: "production",
      DATABASE_URL: "sqlite:///" + path.join(dir, "journeys.db"),
      TENANT_IDENTITIES: JSON.stringify({
        northstar: {
          ops: { role: "admin", token: "local-test-operations" },
          analyst: { role: "analyst", token: "local-test-analysis" },
          reviewer: { role: "approver", token: "local-test-review" },
          reader: { role: "viewer", token: "local-test-reader" },
        },
      }),
    },
    stdio: ["ignore", "ignore", "pipe"],
  },
);
process.on("exit", () => api.kill());
const origin = await new Promise((resolve, reject) => {
  api.once("error", reject);
  api.once("exit", () => reject(Error("Test API exited before startup")));
  api.stderr.on("data", (chunk) => {
    const url = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+/);
    if (url) resolve(url[0]);
  });
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const errors = [];
const name = "Willow Advisory";
const button = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const heading = (page, name) =>
  page.getByRole("heading", { name, exact: true }).waitFor();
const click = (page, name) => button(page, name).click();
const tab = chooseView;
const notice = (page, text) =>
  page.getByRole("status").filter({ hasText: text }).waitFor();
const draft = (page) => page.getByLabel("Editable draft");
const check = async (page, stage) => {
  const [width, content] = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  assert.ok(content <= width + 1, stage + " overflow " + content);
  assert.deepEqual(errors, []);
  if (out)
    await page.screenshot({
      path: path.join(out, width + "-" + stage + ".png"),
    });
  console.log(stage, width);
};
const signIn = async (
  role,
  width,
  url = origin + "/#executive-intelligence",
) => {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(30000);
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(url);
  await page.getByLabel("Workspace access token").fill("local-test-" + role);
  await button(page, "Connect").click();
  return page;
};
const material = (page, text) =>
  page.locator("input[type=file]").setInputFiles({
    name: "intake.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(text),
  });
const brief = async (page, inputs) => {
  await page
    .locator("summary")
    .filter({ hasText: /^Working brief/ })
    .click();
  for (const input of inputs)
    await page.locator("summary").filter({ hasText: input }).first().waitFor();
};
const prepare = async (page, title) => {
  await click(page, "Prepare " + title);
  await notice(page, "Run finished");
};
const approve = async (page, title, version = 1) => {
  await click(page, "Approve " + title + " v" + version);
  await notice(
    page,
    title === "Launch authorisation" ? "Release authorised" : "Approval saved",
  );
};
const project = (page) => new URL(page.url()).searchParams.get("project");
const save = async (page, text) => {
  await draft(page).fill(text);
  await click(page, "Save new version");
  await notice(page, "New version saved");
};
const inbox = async (page, discipline, title) => {
  await tab(page, "My Work");
  await page
    .getByLabel("Specialist workspace")
    .selectOption({ label: discipline });
  const item = button(page, new RegExp("^" + title + " " + name));
  await item.press("Enter");
  await heading(page, title);
};
const download = async (page, type) => {
  const file = page.waitForEvent("download");
  await click(page, "Download " + type + " ZIP");
  const zip = await (await file).path();
  return execFileSync("unzip", ["-p", zip, "index.html"], { encoding: "utf8" });
};

try {
  const ops = await signIn("operations", 1366);
  await click(ops, "Team workspace");
  await tab(ops, "Intake");
  await ops.getByLabel("Project or client").fill("Harbour Studio");
  await ops.getByLabel("Project owner").fill("Robin");
  await ops.getByLabel("Requested deadline").fill("2035-09-10");
  await material(ops, "Fictional practice brief.");
  await click(ops, "Create project");
  await heading(ops, "Harbour Studio");
  await tab(ops, "Intake");
  await ops.getByLabel("Project or client").fill(name);
  await ops.getByLabel("Project owner").fill("Robin");
  await ops.getByLabel("Requested deadline").fill("2026-01-02");
  await ops.getByLabel("Pages in order").fill("Home, Contact");
  await material(ops, "Discovery record for a fictional advice practice.");
  await click(ops, "Create project");
  await heading(ops, name);
  const id = project(ops);
  assert.ok(id);
  await click(ops, "Intake materials");
  await ops.locator("summary").filter({ hasText: "intake.txt" }).click();
  await ops.getByText(/Discovery record for/).waitFor();
  for (const [kind, text] of [
    ["brand", "Plain language and an ink palette."],
    ["seo", "Local advice and consultations."],
  ]) {
    await ops.getByLabel("Replace or add").selectOption(kind);
    await material(ops, text);
    await click(ops, "Save source version");
    await ops.locator("h3").filter({ hasText: kind }).waitFor();
  }
  await tab(ops, "Commercial value");
  await ops.getByLabel("Agreed fee £").fill("1200");
  await click(ops, "Save estimate");
  await notice(ops, "Estimate saved");
  await ops.getByText(/No measured comparator/).waitFor();
  await tab(ops, "Schedule");
  const people = ops.getByLabel("Team member");
  await people.first().fill("analyst");
  await ops.getByLabel("Hours / day").first().fill("2");
  await ops.getByLabel("Review window").fill("2");
  await click(ops, "Recalculate portfolio");
  await notice(ops, "Team schedule recalculated");
  for (const title of ["Discovery brief", "Brand system", "Positioning"]) {
    await click(ops, title + " →");
    await ops.getByLabel("Assigned to").selectOption({ label: "analyst" });
    await notice(ops, "Assignment saved");
    await tab(ops, "Schedule");
  }
  const brand = ops.getByRole("row").filter({ hasText: "Brand system" });
  assert.equal(await brand.locator("td").nth(2).innerText(), "analyst");
  assert.ok(Number(await brand.locator("td").nth(3).innerText()) >= 1);
  const eta = () =>
    ops
      .getByRole("heading", { name: new RegExp("^" + name + " ·") })
      .innerText();
  const slow = await eta();
  await ops.getByLabel("Hours / day").first().fill("8");
  await ops.getByLabel("Review window").fill("0");
  await click(ops, "Recalculate portfolio");
  await notice(ops, "Team schedule recalculated");
  assert.ok((await eta()) < slow);
  assert.equal(await brand.locator("td").nth(3).innerText(), "0");
  await check(ops, "resource-plan");
  await click(ops, "← Workspace metrics");
  await click(ops, new RegExp("^" + name + " Robin"));
  await button(ops, /forecast loss\s*£[\d,.]+\s*-?[\d.]+% margin/i)
    .filter({ hasText: /-[\d.]+% margin/ })
    .waitFor();
  await click(ops, /^Harbour Studio Robin/);
  await click(ops, "Forecast & assumptions");
  await heading(ops, "Team workload");
  assert.notEqual(project(ops), id);
  await ops.goBack();
  await heading(ops, "Harbour Studio");
  await click(ops, new RegExp("^" + name + " Robin"));
  await click(ops, "Review commercial value");
  await heading(ops, "Project profitability");
  assert.equal(project(ops), id);
  await ops.goBack();
  await heading(ops, name);
  await click(ops, "Project evidence");
  await heading(ops, "Project evidence");
  assert.equal(project(ops), id);
  await ops.goBack();
  await heading(ops, name);
  await click(ops, "Start Discovery brief");
  await heading(ops, "Discovery brief");
  assert.equal(project(ops), id);
  await prepare(ops, "Discovery brief");
  await button(ops, "Run ready steps (1)").waitFor();
  await check(ops, "director-decision");
  // Two other sessions see the same saved draft, with different capabilities.
  const analyst = await signIn("analysis", 768, ops.url());
  await draft(analyst).waitFor();
  assert.equal(await button(analyst, /^Approve /).count(), 0);
  await tab(analyst, "My Work");
  await analyst
    .getByRole("button", { name: /^Mine ·/, pressed: true })
    .waitFor();
  await button(analyst, new RegExp("^Discovery brief " + name)).press("Enter");
  await draft(analyst).fill("An unsaved alternative");
  const original = analyst.url();
  const dismissed = [];
  analyst.on("dialog", async (dialog) => {
    dismissed.push(dialog.message());
    await dialog.dismiss();
  });
  await click(analyst, "← My Work");
  await click(analyst, /^Follow handoff · Positioning/);
  await tab(analyst, "Schedule");
  await click(analyst, "Refresh team");
  await click(analyst, "← Workspace metrics");
  await click(analyst, "Fictional portfolio");
  await analyst
    .getByLabel("Team project")
    .selectOption({ label: "Harbour Studio" });
  assert.equal(dismissed.length, 7);
  const backDialog = analyst.waitForEvent("dialog");
  await analyst.goBack();
  await backDialog;
  await analyst.waitForURL(original);
  assert.equal(dismissed.length, 8);
  assert.equal(analyst.url(), original);
  assert.equal(await draft(analyst).inputValue(), "An unsaved alternative");
  const review = await signIn("review", 390, ops.url());
  await heading(review, "Discovery brief");
  assert.equal(await draft(review).count(), 0);
  await approve(review, "Discovery brief");
  await click(analyst, "Save new version");
  await analyst
    .getByRole("alert")
    .filter({ hasText: "Project changed on another device" })
    .waitFor();
  assert.equal(await draft(analyst).inputValue(), "An unsaved alternative");
  await click(analyst, "Undo edits");
  assert.doesNotMatch(await draft(analyst).inputValue(), /unsaved alternative/);
  await click(analyst, "Refresh team");
  await notice(analyst, "Team workspace refreshed");
  await click(ops, "Refresh team");
  await notice(ops, "Team workspace refreshed");
  await click(ops, "Run ready steps (2)");
  await ops.getByLabel("Try a headline").fill("Advice you can act on");
  await click(ops, "Modern");
  await ops.getByLabel("Background colour").fill("#fff8ed");
  await ops.getByLabel("Accent colour").fill("#bda5ef");
  await ops.getByText("Type, voice & positioning", { exact: true }).click();
  await ops.getByLabel("Type pairing").selectOption("Italic");
  await click(ops, "Save concept");
  await notice(ops, "Project library updated");
  await ops.reload();
  await click(ops, "Project library · 1");
  await click(ops, "Preview concept");
  await ops.getByRole("group", { name: "Identity moodboard" }).waitFor();
  assert.equal(
    await ops.getByLabel("Try a headline").inputValue(),
    "Advice you can act on",
  );
  await click(ops, "Use direction in draft");
  await click(ops, "Save new version");
  await notice(ops, "New version saved");
  await approve(ops, "Brand system", 2);
  await approve(ops, "Cost and scope limit");
  await click(analyst, "Refresh team");
  await notice(analyst, "Team workspace refreshed");
  await inbox(analyst, "Brand strategy & positioning", "Positioning");
  await brief(analyst, [
    "Discovery brief v1",
    "Brand system v2",
    "Cost and scope limit v1",
  ]);
  await prepare(analyst, "Positioning");
  await save(
    analyst,
    "Local advisers who explain each choice in plain language.",
  );
  await analyst.reload();
  await draft(analyst).waitFor();
  assert.match(await draft(analyst).inputValue(), /Local advisers/);
  const positionUrl = analyst.url();
  await analyst.goBack();
  await heading(analyst, "My Work");
  assert.equal(
    await analyst.getByLabel("Specialist workspace").inputValue(),
    "Brand strategy & positioning",
  );
  await analyst.goForward();
  await heading(analyst, "Positioning");
  assert.equal(analyst.url(), positionUrl);
  await ops.goto(positionUrl);
  await approve(ops, "Positioning", 2);
  await check(ops, "strategy-approved");

  await inbox(ops, "Copywriting & content", "Page copy");
  await check(ops, "copy-blocker");
  await click(ops, /^Open Search strategy/);
  await click(ops, /^Open Sitemap/);
  await prepare(ops, "Sitemap");
  await approve(ops, "Sitemap");
  await inbox(ops, "Identity & creative direction", "Creative direction");
  await brief(ops, ["Positioning v2", "Brand system v2", "Source · brand v1"]);
  await prepare(ops, "Creative direction");
  await click(ops, "Compare directions");
  await click(ops, "Preview Modern");
  await click(ops, "Single preview");
  await ops.getByLabel("Try a headline").fill("Advice you can act on");
  await click(ops, "Stationery");
  await click(ops, "Use ridge photograph");
  await click(ops, "Expand artwork");
  assert.equal(
    await button(ops, "Stationery").getAttribute("aria-pressed"),
    "true",
  );
  await click(ops, "Expand artwork");
  await click(ops, "Website");
  await click(ops, "Use direction in draft");
  assert.match(
    await draft(ops).inputValue(),
    /#202248.*Advice you can act on/s,
  );
  assert.ok(await button(ops, "Approve Creative direction v1").isDisabled());
  await check(ops, "identity-board");
  await click(ops, "Review edits");
  assert.ok(await draft(ops).evaluate((el) => el === document.activeElement));
  await click(ops, "Undo edits");
  await click(ops, "Load approved brand v2");
  assert.equal(
    await ops.getByLabel("Background colour").inputValue(),
    "#fff8ed",
  );
  assert.equal(await ops.getByLabel("Accent colour").inputValue(), "#bda5ef");
  assert.equal(
    await ops.getByLabel("Try a headline").inputValue(),
    "Advice you can act on",
  );
  await click(ops, "Use direction in draft");
  await click(ops, "Save new version");
  await notice(ops, "New version saved");
  await approve(ops, "Creative direction", 2);
  await inbox(ops, "SEO", "Search strategy");
  await brief(ops, ["Sitemap v1", "Source · seo v1"]);
  await prepare(ops, "Search strategy");
  await draft(ops).fill("Missing metadata");
  await ops.getByText(/Check formatting/).waitFor();
  assert.ok(await button(ops, "Save new version").isDisabled());
  // Well-formed but deliberately duplicated titles must fail real package QA.
  await save(
    ops,
    "Advice | Discover our practice\nAdvice | Contact the practice",
  );
  await approve(ops, "Search strategy", 2);
  await inbox(ops, "Copywriting & content", "Page copy");
  await brief(ops, [
    "Positioning v2",
    "Search strategy v2",
    "Sitemap v1",
    "Brand system v2",
  ]);
  await check(ops, "copy-brief");
  await prepare(ops, "Page copy");
  const originalCopy = await draft(ops).inputValue();
  const costs = ops.getByText("Cost of a revision", { exact: true });
  await costs.click();
  const scenario = ops.getByRole("region", { name: "Studio costs" });
  await scenario.getByText(/Content across the project/).waitFor();
  await scenario.getByRole("slider").press("ArrowRight");
  await scenario.getByText(/extra cost at the same fee/).waitFor();
  await costs.click();
  assert.equal(await draft(ops).inputValue(), originalCopy);
  const sitemap = ops.getByRole("group", { name: "Sitemap pages" });
  await button(sitemap, "Contact").click();
  await click(ops, "Phone preview");
  await click(ops, "Use description as draft");
  assert.equal(
    (await draft(ops).inputValue()).split("\n")[1],
    "Contact the practice",
  );
  await ops.getByLabel("Edit page 2").fill("Book an appointment today.");
  assert.equal(
    await draft(ops).inputValue(),
    originalCopy.split("\n")[0] + "\nBook an appointment today.",
  );
  await click(ops, "Save page option");
  await notice(ops, "Project library updated");
  assert.equal(
    await ops.getByLabel("Edit page 2").inputValue(),
    "Book an appointment today.",
  );
  await ops.getByLabel("Edit page 2").fill("An alternate second page.");
  await click(ops, "Use this wording");
  assert.equal(
    await ops.getByLabel("Edit page 2").inputValue(),
    "Book an appointment today.",
  );
  await click(ops, "Compare v1");
  await ops
    .getByRole("heading", { name: "Page studio" })
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 135));
  await check(ops, "page-studio");
  await click(ops, "Restore this page in draft");
  assert.equal(await draft(ops).inputValue(), originalCopy);
  await ops.getByLabel("Edit page 2").fill("100% guaranteed");
  await click(ops, "guaranteed");
  assert.equal(
    await ops
      .getByLabel("Edit page 2")
      .evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)),
    "guaranteed",
  );
  await click(ops, "Undo edits");
  assert.equal(await draft(ops).inputValue(), originalCopy);
  await click(ops, "Reject");
  await ops
    .getByRole("alert")
    .filter({ hasText: "reviewer’s reason" })
    .waitFor();
  await ops.getByLabel("Reviewer note").fill("Add a clear invitation.");
  await click(ops, "Reject");
  await notice(ops, "Feedback saved");
  await ops.getByText("Changes requested · v1").waitFor();
  await ops.reload();
  await ops
    .getByText("ops · Add a clear invitation.", { exact: true })
    .first()
    .waitFor();
  await ops
    .locator("summary")
    .filter({ hasText: /^Expert guidance/ })
    .click();
  await ops
    .locator("summary")
    .filter({ hasText: /Review signals/ })
    .click();
  await ops
    .getByLabel("Proposed correction")
    .fill("Lead with an invitation to get in touch.");
  await ops.getByLabel("Share with all dependent stages if approved").check();
  await click(ops, "Propose correction");
  await notice(ops, "Guidance submitted");
  await click(ops, "Expert memory");
  await ops.getByText(/reviewer feedback v1/).waitFor();
  ops.once("dialog", (dialog) => dialog.accept());
  await click(ops, "Approve guidance #1");
  await notice(ops, "Guidance decision saved");
  await ops
    .locator("summary")
    .filter({ hasText: /^Expert guidance/ })
    .click();
  await ops
    .locator("summary")
    .filter({ hasText: /Review signals/ })
    .click();
  const trail = ops.getByRole("region", { name: "Correction 1 history" });
  await trail.getByText(/original wording is unchanged/).waitFor();
  await trail.getByText("Trace through departments").click();
  await trail.getByRole("button", { name: /Website production/ }).waitFor();
  await trail.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await check(ops, "correction");
  await save(ops, "Find local advice today.\nGet in touch today.");
  await approve(ops, "Page copy", 3);
  await inbox(ops, "Website development", "Website production");
  await brief(ops, [
    "Creative direction v2",
    "Page copy v3",
    "Search strategy v2",
  ]);
  await click(ops, "Build preview ZIP");
  await notice(ops, "Run finished");
  const preview = await download(ops, "preview");
  assert.match(preview, /Find local advice today/);
  assert.match(preview, /font-family:Georgia,serif;font-style:italic/);
  assert.match(preview, /--paper:#FFF8ED;--accent:#BDA5EF/i);
  assert.match(preview, /<h1>Advice you can act on<\/h1>/);
  const proof = ops.frameLocator('iframe[title="Website proof · Home"]');
  await proof.locator("body.Modern").waitFor();
  assert.equal(await proof.locator("h1").innerText(), "Advice you can act on");
  await proof.getByText("Find local advice today.").waitFor();
  await ops
    .getByRole("region", { name: "Website proof" })
    .evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 135));
  if (out) {
    // The sandboxed proof may be throttled while another role's tab is
    // foregrounded. Composite it before capturing the parent page.
    await ops.bringToFront();
    await ops.waitForTimeout(750);
  }
  await check(ops, "saved-website");
  await approve(ops, "Website production");
  await inbox(ops, "Quality assurance", "Automated QA");
  await click(ops, "Run website checks");
  await ops
    .getByRole("alert")
    .filter({ hasText: "Supply a unique SEO title" })
    .waitFor();
  await notice(ops, "Automated QA failed");
  assert.equal(await button(ops, /^Approve Automated QA/).count(), 0);
  await check(ops, "qa-remediation");
  await click(ops, "Inspect Search strategy →");
  await ops
    .getByText(/Reopens Page copy, Website production, Automated QA/)
    .waitFor();
  await save(
    ops,
    "Advice | Discover our practice\nContact | Contact the practice",
  );
  await approve(ops, "Search strategy", 3);
  await prepare(ops, "Page copy");
  await approve(ops, "Page copy", 4);
  await click(ops, "Build preview ZIP");
  await notice(ops, "Run finished");
  const approvedHtml = await download(ops, "preview");
  await approve(ops, "Website production", 2);
  await click(ops, "Run website checks");
  await approve(ops, "Automated QA", 2);
  await inbox(ops, "Client communications", "Client communication");
  await brief(ops, ["Automated QA v2", "Page copy v4"]);
  await prepare(ops, "Client communication");
  await approve(ops, "Client communication");
  await inbox(ops, "Project & resource management", "Launch authorisation");
  await click(ops, "Prepare Launch authorisation");
  await ops.getByText(/QA v2 approved for this build/).waitFor();
  for (const label of [
    /Client accepted/,
    /Rights and privacy/,
    /Hosting, form/,
  ])
    await ops.getByLabel(label).check();
  await approve(ops, "Launch authorisation");
  assert.equal(await download(ops, "release"), approvedHtml);
  const viewer = await signIn("reader", 320, ops.url());
  await button(viewer, "Download release ZIP").waitFor();
  assert.equal(
    await button(viewer, /^(Intake|Approve |Assign to me|Prepare )/).count(),
    0,
  );
  await teamTrigger(viewer).click();
  assert.equal(
    await teamViews(viewer).getByRole("button", { name: "Intake" }).count(),
    0,
  );
  await viewer.keyboard.press("Escape");
  await check(viewer, "viewer-release");
  for (const [field, value] of [
    ["project", "unavailable"],
    ["step", "unknown"],
  ]) {
    const invalid = new URL(positionUrl);
    invalid.searchParams.set(field, value);
    await viewer.goto(invalid.href);
    await click(viewer, "Return to portfolio");
    await viewer.getByRole("region", { name: "Project progress" }).waitFor();
  }
  // An upstream release belongs to a different project. Follow it from a
  // scoped queue, inspect the reverse edge, then restore the original task.
  await tab(ops, "Intake");
  await ops.getByLabel("Project or client").fill("Harbour Events");
  await ops.getByLabel("Project owner").fill("Jamie");
  await ops.getByLabel("Requested deadline").fill("2035-10-10");
  await ops
    .getByLabel("Website depends on release of")
    .selectOption({ label: "Harbour Studio" });
  await material(ops, "Fictional page for local events.");
  await click(ops, "Create project");
  await heading(ops, "Harbour Events");
  const eventsId = project(ops);
  await tab(ops, "My Work");
  await ops
    .getByRole("group", { name: "Work scope" })
    .getByRole("button", { name: "Harbour Events" })
    .click();
  await ops
    .getByLabel("Specialist workspace")
    .selectOption({ label: "Website development" });
  await click(ops, /^Blocked ·/);
  await click(ops, /^Website production Harbour Events/);
  await click(ops, /^Follow handoff · Harbour Studio \/ Launch authorisation/);
  await heading(ops, "Launch authorisation");
  assert.notEqual(project(ops), eventsId);
  await click(ops, /^Next steps/);
  await button(
    ops,
    /^Follow handoff · Harbour Events \/ Website production/,
  ).waitFor();
  await click(ops, "← My Work");
  const spot = ops.getByRole("region", { name: "Work spotlight" });
  await spot.getByRole("heading", { name: "Website production" }).waitFor();
  assert.equal(project(ops), eventsId);
  assert.equal(new URL(ops.url()).searchParams.get("workScope"), "project");
  assert.equal(
    await ops.getByLabel("Specialist workspace").inputValue(),
    "Website development",
  );
  console.log("Cross-project handoffs and scoped return passed.");
  assert.deepEqual(errors, []);
  console.log(
    "Specialist handoffs, role boundaries, recovery and signed ZIP passed.",
  );
} catch (error) {
  for (const context of browser.contexts())
    for (const page of context.pages())
      console.error(
        page.url(),
        (await page.locator("body").innerText()).slice(0, 1250),
      );
  throw error;
} finally {
  await browser.close();
  if (api.kill()) await once(api, "exit");
  await rm(dir, { recursive: true, force: true });
}
