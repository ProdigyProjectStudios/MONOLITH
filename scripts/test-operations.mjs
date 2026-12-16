// Read-only seeded demo. Supports approval of independent brand work before review.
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
  const board = page.getByRole("region", { name: "Portfolio outlook" });
  const spot = page.getByRole("region", { name: "Work spotlight" });
  const click = async (name, root = page) =>
    root.getByRole("button", { name }).press("Enter");
  const widths = [1440, 1024, 768, 390, 320];
  const capture = async (label) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo(0, 0);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
        label + " overflow " + width,
      );
      if (label === "portfolio") {
        assert.ok(
          await board
            .getByRole("button", { name: /^Show project details/ })
            .last()
            .evaluate((el) => {
              const list = el.parentElement.parentElement;
              return list.scrollHeight <= list.clientHeight + 1;
            }),
          "Small portfolio is clipped at " + width,
        );
      }
      if (out)
        await page.screenshot({
          path: path.join(out, width + "-" + label + ".png"),
        });
      assert.deepEqual(errors, []);
      console.log(label, width);
    }
  };
  await page.goto(origin + "/?agency=team#agency-operations");
  await board.waitFor();
  await capture("portfolio");
  const sort = board.getByLabel("Order portfolio by");
  for (const order of ["Cost overrun", "Lowest profit"]) {
    await sort.selectOption({ label: order });
    await board
      .getByRole("button", { name: /^Show project details/ })
      .first()
      .waitFor();
    assert.match(
      await board
        .getByRole("button", { name: /^Show project details/ })
        .first()
        .innerText(),
      /Eastmere Arts/,
    );
  }
  await click(/^Show project details for Eastmere/, board);
  await page
    .getByRole("heading", { name: "Eastmere Arts", exact: true })
    .waitFor();
  await click(/^Open Birch & Reed Law reviews/, board);
  await spot.getByRole("heading", { name: "Discovery brief" }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get("workScope"), "project");
  await page.reload();
  await spot
    .getByRole("button", { name: /Inspect handoff · Positioning/ })
    .waitFor();
  await capture("queue");
  await click("All projects");
  await click("Next task", spot);
  assert.match(await spot.innerText(), /Eastmere Arts|Birch & Reed Law/);
  await page.getByLabel("Team project").selectOption({ label: "Moss & Field" });
  await page.getByText("No items match this view.").waitFor();
  await page
    .getByLabel("Team project")
    .selectOption({ label: "Birch & Reed Law" });
  await click(/^Blocked ·/);
  await spot
    .getByRole("button", { name: /Inspect handoff · Discovery brief/ })
    .waitFor();
  await click(/^Reviews ·/);
  await click(/Inspect handoff · Positioning/, spot);
  await page
    .getByRole("heading", { name: "Positioning", exact: true })
    .waitFor();
  assert.equal(new URL(page.url()).searchParams.has("workScope"), false);
  await page.goBack();
  await spot.getByRole("heading", { name: "Discovery brief" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Scoped handoffs, sorting, filters and Back passed.");
} finally {
  await browser.close();
}
