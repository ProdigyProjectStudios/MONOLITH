import { chooseView, checkTeamMenu } from "./team-menu.mjs";
/** Read-only, synthetic, seeded MONOLITH_TEAM_DEMO server on loopback. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3000";
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const gl = process.env.MONOLITH_2D !== "1";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: [
    "--disable-dev-shm-usage",
    ...(gl
      ? ["--enable-unsafe-swiftshader", "--disable-gpu-compositing"]
      : ["--disable-webgl", "--disable-gpu"]),
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.setDefaultTimeout(40000);
  await page.route("**/*", (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (
      url.origin !== origin ||
      (url.pathname.startsWith("/api/team") && req.method() !== "GET")
    ) {
      errors.push(req.method() + " " + url.pathname);
      return route.abort();
    }
    return route.continue();
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + " " + new URL(r.url()).pathname);
  });
  const button = (name, root = page) =>
    root.getByRole("button", { name, exact: typeof name === "string" });
  const tab = (name) => chooseView(page, name);
  const snap = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    });
    const [w, content, visible] = await page.evaluate(() => [
      innerWidth,
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    assert.ok(
      content <= visible + 1,
      label + " overflows " + content + "/" + visible,
    );
    assert.deepEqual(errors, []);
    if (out)
      await page.screenshot({ path: path.join(out, w + "-" + label + ".png") });
    console.log(label, w);
  };
  const board = page.getByRole("region", { name: "Delivery decisions" });
  await page.goto(origin + "/#executive-intelligence");
  await button("Test approval windows").waitFor();
  await page.getByText("Throughput", { exact: true }).first().waitFor();
  await snap("executive");
  await button("Test approval windows").press("Enter");
  const slider = page.getByLabel("Weekdays per human review");
  await slider.press("Home");
  const shifts = button(/Birch & Reed Law.*earlier/);
  await shifts.waitFor();
  await board.evaluate((el) =>
    window.scrollBy(0, el.getBoundingClientRect().top - 62),
  );
  await snap("trial");
  await slider.press("End");
  await button(/Birch & Reed Law.*later/).waitFor();
  await button("Match current plan").press("Enter");
  await button(/Birch & Reed Law.*Unchanged/).waitFor();
  await button("Explore delivery layers").press("Enter");
  const layer = button(/01 Discovery brief Awaiting approval/, board);
  await layer.focus();
  await snap("layers");
  await layer.press("Enter");
  await page.getByLabel("Editable draft").waitFor();
  if (gl) {
    const map = page.locator('canvas[aria-label="Deliverable handoffs"]');
    await map.waitFor();
    await page.locator('button[aria-label$=". Inspect"]').first().waitFor();
    assert.ok(
      await map.evaluate((c) => !c.getContext("webgl2").isContextLost()),
    );
  } else await page.locator("[data-topology-field]").waitFor();
  await checkTeamMenu(page);
  await snap("specialist");
  await page.getByLabel("Inspect a handoff").selectOption("position");
  await button(/Blocked · View/).press("Enter");
  await page
    .getByRole("heading", { name: "Positioning", exact: true })
    .waitFor();
  await tab("My Work");
  await button(/^Reviews ·/).click();
  await button(/^Discovery brief Birch/).waitFor();
  await snap("reviews");
  await tab("Commercial value");
  const effort = page.getByRole("group", { name: "Department effort" });
  await button(/^Content/, effort).press("Enter");
  const task = button(
    /^Search strategy/,
    page.getByRole("region", { name: "Project economics" }),
  );
  await task.waitFor();
  await snap("profit");
  await task.press("Enter");
  await page
    .getByRole("heading", { name: "Search strategy", exact: true })
    .waitFor();
  await tab("Evidence");
  await page.getByLabel("Search evidence").fill("absent-draft-0000");
  await page.getByText(/No matching sources/).waitFor();
  await page.getByLabel("Search evidence").clear();
  await snap("evidence");
  await tab("History");
  await page.getByLabel("Search history").fill("absent-event-0000");
  await page.getByText(/No matching activity/).waitFor();
  await page.getByLabel("Search history").clear();
  await snap("history");
  await tab("Intake");
  await page.getByLabel("Project or client").fill("Fictional launch");
  await page.getByText("Fictional launch", { exact: true }).waitFor();
  await snap("intake");
  await page.getByLabel("Project or client").clear();
  page.once("dialog", async (dialog) => {
    assert.match(dialog.message(), /Discard your unsaved team edits/);
    await dialog.accept();
  });
  await tab("Schedule");
  await page.getByText("Team workload", { exact: true }).waitFor();
  await button("Focus on dates").press("Enter");
  await button("Show assignments").waitFor();
  await page.locator("summary").filter({ hasText: "Producer" }).first().click();
  await button(/^Birch & Reed Law.*assignment/).waitFor();
  await snap("schedule");
  await button("Show assignments").press("Enter");
  await tab("Execution");
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 920 });
    if (width === 768) {
      // The hidden map must not publish zero-size label positions.
      if (gl)
        await page
          .locator('button[aria-label$=". Inspect"]')
          .first()
          .waitFor({ state: "detached" });
      await button(/^Explore handoffs/).press("Enter");
    }
    if (gl) {
      const labels = page.locator('button[aria-label$=". Inspect"]');
      await labels.first().waitFor();
      if (width < 490)
        await page.locator("button[data-tiled]").first().waitFor();
      await page
        .getByLabel("Inspect a handoff")
        .evaluate((el) =>
          el.closest("section")?.scrollIntoView({ block: "center" }),
        );
      const boxes = await labels.evaluateAll((els) =>
        els.map((el) => el.getBoundingClientRect().toJSON()),
      );
      assert.equal(boxes.length, 4);
      for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(0, i)) {
          assert.ok(
            a.bottom <= b.top + 1 ||
              b.bottom <= a.top + 1 ||
              a.right <= b.left + 1 ||
              b.right <= a.left + 1,
            "Handoff labels overlap at " + width,
          );
        }
    }
    await checkTeamMenu(page);
    await snap("handoffs");
  }
} finally {
  await browser.close();
}
