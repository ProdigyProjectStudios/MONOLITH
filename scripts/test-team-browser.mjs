import { chooseView, teamTrigger } from "./team-menu.mjs";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:" + Number(process.env.MONOLITH_TEST_PORT || 9016);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
const errors = [];

async function session(token, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(origin + "/#executive-intelligence");
  await page.getByLabel("Workspace access token").fill(token);
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page
    .getByRole("button", { name: "Team workspace", exact: true })
    .click();
  await teamTrigger(page).waitFor();
  return page;
}
const check = async (page, step) => {
  const widths = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  assert.ok(widths[1] <= widths[0] + 1, step + " overflow " + widths);
  assert.deepEqual(errors, []);
  console.log(step, widths);
};
async function release(width) {
  const id = "Elm Studio " + Date.now();
  const page = await session("local-test-operations", width);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await chooseView(page, "Intake");
  await page.getByLabel("Project or client").fill(id);
  await page.getByLabel("Project owner").fill("Morgan");
  await page.getByLabel("Requested deadline").fill("2030-07-12");
  await page
    .getByLabel("Pages in order", { exact: false })
    .fill("Home, Contact");
  await page.locator("input[type=file]").setInputFiles({
    name: "brief.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("A website to help local residents book advice."),
  });
  await click("Create project");
  await page.getByRole("heading", { name: id, exact: true }).waitFor();
  await check(page, "portfolio");
  await chooseView(page, "Schedule");
  await page.getByText("Team workload", { exact: true }).waitFor();
  await check(page, "schedule");
  await chooseView(page, "Commercial value");
  await page.getByLabel("Agreed fee £").fill("5000");
  await page.getByLabel("Design baseline h").fill("20");
  await click("Save estimate");
  await page.getByText("20 h", { exact: true }).first().waitFor();
  await check(page, "commercial value");
  await chooseView(page, "Execution");
  await click("Run ready steps (2)");
  await click("Approve Discovery brief v1");
  await click("Approve Brand system v1");
  await click("Run ready steps (1)");
  await click("Approve Cost and scope limit v1");
  await click("Run ready steps (2)");
  await click("Approve Positioning v1");
  await click("Approve Sitemap v1");
  await click("Run ready steps (2)");
  await click("Approve Creative direction v1");
  await click("Approve Search strategy v1");
  await click("Run ready steps (1)");
  await click("Approve Page copy v1");
  await click("Run ready steps (1)");
  await click("Approve Website production v1");
  await click("Run ready steps (1)");
  await click("Approve Automated QA v1");
  await click("Run ready steps (1)");
  await click("Approve Client communication v1");
  await click("Run ready steps (1)");
  await page.getByLabel(/Client accepted/).check();
  await page.getByLabel(/Rights and privacy/).check();
  await page.getByLabel(/Hosting, form/).check();
  await click("Approve Launch authorisation v1");
  await page
    .getByText(/Release authorised/)
    .first()
    .waitFor();
  const download = page.waitForEvent("download");
  await click("Download release ZIP");
  assert.match((await download).suggestedFilename(), /website-r\d+.zip/);
  console.log("Release reached");
  await chooseView(page, "Connections");
  await page.getByRole("button", { name: "Connect gmail" }).waitFor();
  await check(page, "connectors");
  await click("← Workspace metrics");
  await page.getByText("Delivery economics", { exact: true }).waitFor();
  await check(page, "executive value");
  await page.close();
  if (width !== 1440) return;
  const other = await session("local-test-analysis", 390);
  await other.getByLabel("Team project").selectOption({ label: id });
  for (const name of [
    "Portfolio",
    "My Work",
    "Execution",
    "Schedule",
    "Evidence",
    "Commercial value",
    "History",
    "Intake",
    "Connections",
  ]) {
    await chooseView(other, name);
    await other.waitForTimeout(100);
    await check(other, name);
    if (name === "Execution") {
      await other
        .getByRole("button", { name: "Download release ZIP" })
        .waitFor();
      assert.equal(
        await other.getByRole("button", { name: /^Approve / }).count(),
        0,
      );
    }
  }
  await other.reload();
  await other.getByLabel("Team project").waitFor();
  await other
    .getByRole("button", { name: "Fictional portfolio", exact: true })
    .click();
  await other.getByRole("button", { name: "90-second walkthrough" }).waitFor();
  await check(other, "sandbox");
  await other.close();
}
try {
  // Three complete launches on one account can exhaust the production
  // request budget. Space the fixtures without retrying approval writes.
  let nextStart = 0;
  for (const width of [1440, 768, 390]) {
    const wait = nextStart - Date.now();
    if (wait > 0) await delay(wait);
    nextStart = Date.now() + 31000;
    await release(width);
  }
} catch (e) {
  for (const ctx of browser.contexts())
    for (const p of ctx.pages())
      console.log((await p.locator("body").innerText()).slice(0, 2000));
  throw e;
} finally {
  await browser.close();
}
