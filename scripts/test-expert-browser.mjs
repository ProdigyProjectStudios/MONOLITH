/** Loopback only. Run against the disposable named test server in HANDOVER.md. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:9016";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const errors = [];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const click = (page, name) => button(page, name).click();
const tab = (page, name) =>
  click(page.getByRole("group", { name: "Team views" }), name);
const expand = (page) =>
  page
    .locator("summary")
    .filter({ hasText: /^Expert guidance/ })
    .click();
const status = (page, text) =>
  page.getByRole("status").filter({ hasText: text }).waitFor();
async function open(width, url) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(url);
  return page;
}
async function capture(page, name) {
  const [width, content] = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  assert.ok(content <= width + 1, name + " overflow " + content);
  assert.deepEqual(errors, []);
  if (out)
    await page.screenshot({
      path: path.join(out, width + "-" + name + ".png"),
    });
  console.log(name, width);
}
try {
  const ops = await open(
    1366,
    origin + "/?agency=team&view=Connections#agency-operations",
  );
  await ops.getByLabel("Workspace access token").fill("local-test-operations");
  await click(ops, "Connect");
  const label = "Design review " + Date.now();
  await ops.getByLabel("Invitation label").fill(label);
  await click(ops, "Create invitation");
  const code = await ops.getByLabel("One-time invitation code").inputValue();
  const url = await ops.getByLabel("Demo entry address").inputValue();
  assert.equal(url, origin + "/?demo=1");
  await click(ops, "Hide code");
  const page = await open(390, url);
  const requested = new Set();
  page.on("request", (r) => requested.add(new URL(r.url()).pathname));
  await page.getByLabel("Invitation code").fill(code);
  await click(page, "Enter demonstration");
  await page.getByRole("region", { name: "Delivery decisions" }).waitFor();
  await capture(page, "demo");
  await tab(page, "Execution");
  await click(page, "Prepare Discovery brief");
  await status(page, "Run finished");
  await expand(page);
  await page.getByLabel("Ask about this work").fill("Who runs the bookshops?");
  await click(page, "Search project");
  await page
    .locator("blockquote")
    .filter({ hasText: "independent bookshops" })
    .first()
    .waitFor();
  await capture(page, "expert-mobile");
  await page.reload();
  await expand(page);
  await page.getByText("Who runs the bookshops?", { exact: true }).waitFor();
  await click(page, "Expert memory");
  await page.getByLabel("Guidance type").selectOption("standard");
  await page
    .getByLabel("Specialist guidance")
    .fill("Request a signed content inventory.");
  await page.getByLabel("Phrase", { exact: true }).fill("content inventory");
  await page.getByLabel(/Share as context/).check();
  await click(page, "Propose guidance");
  await status(page, "Guidance submitted");
  page.once("dialog", (d) => d.accept());
  await click(page, "Approve guidance #1");
  await status(page, "Guidance decision saved");
  assert.ok(await button(page, "Approve Discovery brief v2").isDisabled());
  await page
    .getByText(/Approval blocked/)
    .first()
    .waitFor();
  await page.setViewportSize({ width: 1366, height: 900 });
  const draft = page.getByLabel("Editable draft");
  await draft.fill(
    (await draft.inputValue()) + "\nRequest a signed content inventory.",
  );
  await click(page, "Save new version");
  await status(page, "New version saved");
  await click(page, "Approve Discovery brief v3");
  await status(page, "Approval saved");
  await page
    .getByRole("button", { name: /^Cost and scope limit/ })
    .first()
    .click();
  await expand(page);
  await click(page, "Expert memory");
  await page
    .getByText("Request a signed content inventory.", { exact: true })
    .waitFor();
  await capture(page, "expert-memory");
  await click(page, "Discussion");
  await page
    .getByLabel("Ask about this work")
    .fill("What did we agree about the inventory?");
  await click(page, "Search project");
  const answer = page
    .locator("article")
    .filter({ hasText: "What did we agree" });
  await answer
    .locator("blockquote")
    .getByText(/decision · Discovery brief v3/)
    .waitFor();
  await answer.getByText(/memory · standard #1/).waitFor();
  await answer.scrollIntoViewIfNeeded();
  await capture(page, "expert-evidence");
  await click(page, "Expert memory");
  await page.getByLabel("Guidance type").selectOption("standard");
  await page
    .getByLabel("Specialist guidance")
    .fill("Check the revision allowance.");
  await click(page, "Propose guidance");
  await status(page, "Guidance submitted");
  page.once("dialog", (d) => d.accept());
  await click(page, "Approve guidance #2");
  await status(page, "Guidance decision saved");
  await click(page, "Prepare Cost and scope limit");
  await status(page, "Run finished");
  const check = page.getByLabel(/Confirm standard #2/);
  assert(await check.evaluate((input) => input.required));
  await check.check();
  await click(page, "Approve Cost and scope limit v1");
  await status(page, "Approval saved");
  assert(!requested.has("/api/workspace"));
  assert(!requested.has("/api/records"));
  assert(!page.url().includes(code));
  ops.once("dialog", (d) => d.accept());
  await click(ops, "Revoke " + label);
  await ops.getByText(label + " · revoked").waitFor();
  await page.getByText(/Demo access ended/).waitFor();
  assert.equal(
    await page.getByRole("group", { name: "Team views" }).count(),
    0,
  );
  await page.getByLabel("Invitation code").fill(code);
  await click(page, "Enter demonstration");
  await page.getByText(/Invitation invalid/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Guest authentication, expert guidance, re-review, propagation and revocation passed.",
  );
} finally {
  await browser.close();
}
