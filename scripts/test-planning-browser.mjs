// Read-only seeded demo with independent calendar and reporting checks.
import { chooseView } from "./team-menu.mjs";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3000";
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage", "--disable-webgl", "--disable-gpu"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (
      url.origin !== origin ||
      (url.pathname.startsWith("/api/team") && req.method() !== "GET")
    ) {
      errors.push(req.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const button = (name, root = page) =>
    root.getByRole("button", { name, exact: typeof name === "string" });
  const capture = async (label) => {
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 960 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo(0, 0);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      if (out)
        await page.screenshot({
          path: path.join(out, width + "-" + label + ".png"),
        });
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
        label + " overflow " + width,
      );
      assert.deepEqual(errors, []);
      console.log(label, width);
    }
    await page.setViewportSize({ width: 1440, height: 960 });
  };
  await page.goto(origin + "/?agency=team&view=Schedule#agency-operations");
  const planner = page.getByRole("region", { name: "Shared capacity" });
  await planner.waitFor();
  const hours = planner.getByLabel("Simulated hours per day");
  const days = planner.getByLabel("Simulated approval weekdays");
  const base = await hours.inputValue();
  const slot = planner
    .getByRole("group", { name: "Daily bookings" })
    .getByRole("button")
    .first();
  await slot.press("Enter");
  assert.equal(await slot.getAttribute("aria-pressed"), "true");
  await button("Next capacity window").click();
  await button("Previous capacity window").click();
  await hours.fill("3");
  await days.fill("0");
  await planner.getByText(/Simulation only/).waitFor();
  assert.match(await planner.innerText(), /earlier|later/);
  await capture("capacity");
  await button("Reset plan").click();
  assert.equal(await hours.inputValue(), base);
  await planner.getByText(/Move a slider/).waitFor();
  await chooseView(page, "Commercial value");
  const ledger = page.getByRole("region", { name: "Project economics" });
  const diagram = ledger.getByRole("group", {
    name: "Delivery cost by department",
  });
  await button(/^Production/, diagram).click();
  const effort = ledger.getByRole("group", { name: "Department effort" });
  assert.equal(
    await button(/^Production/, effort).getAttribute("aria-pressed"),
    "true",
  );
  await capture("commercial");
  await button("Compare projects", ledger).click();
  const file = page.waitForEvent("download");
  await button("Export 3 projects", ledger).click();
  const csv = await readFile(await (await file).path(), "utf8");
  assert.equal(csv.match(/Project total/g)?.length, 3);
  assert.match(csv, /Birch & Reed Law/);
  assert.doesNotMatch(csv, /Reconciled/);
  await button(/^Eastmere Arts/, ledger).click();
  await ledger
    .getByText(/Commercial value · Eastmere Arts/i)
    .first()
    .waitFor();
  await button("Inspect schedule", ledger).press("Enter");
  await planner.waitFor();
  await page.getByRole("heading", { name: /^Eastmere Arts ·/ }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Trial, reset, costs, CSV and schedule return passed");
} finally {
  await browser.close();
}
