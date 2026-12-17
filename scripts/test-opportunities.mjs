/** Disposable, read-only Opportunities regression. No decisions or provider calls. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:9017";
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let long = false;
  await page.route("**/*", async (route) => {
    const req = route.request(),
      u = new URL(req.url());
    if (
      u.origin !== origin ||
      (req.method() !== "GET" && u.pathname !== "/api/solutions/trace")
    )
      return route.abort();
    if (long && u.pathname === "/api/solutions") {
      const response = await route.fetch();
      const json = await response.json();
      for (const link of json.signals) link.end = "A".repeat(155);
      return route.fulfill({ response, json });
    }
    return route.continue();
  });
  const b = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const url = origin + "/?stage=Opportunities#operations-intelligence";
  await page.goto(url);
  const first = b(/^Rank 01,/),
    second = b(/^Rank 02,/);
  await first.waitFor();
  await page.evaluate(() => document.fonts.ready);
  async function bounds() {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 600 ? 900 : 960 });
    await page.evaluate(() => document.activeElement?.blur());
    await page.mouse.move(0, 0);
    await page.waitForTimeout(140);
    await bounds();
    assert.equal(await b(/^Rank \d+,/).count(), 8);
    if (out) await page.screenshot({ path: out + "/" + width + "-stacks.png" });
    await second.tap();
    assert.equal(await second.getAttribute("aria-pressed"), "true");
    await second.press("ArrowLeft");
    assert.ok(await first.evaluate((e) => document.activeElement === e));
    await first.press("Enter");
  }
  await b("Compare links").tap();
  await page.getByText(/cases overlap/).waitFor();
  await page.getByText("B minus A").waitFor();
  await bounds();
  await b("End comparison").click();
  await second.tap();
  const linked = page.url();
  assert.ok(new URL(linked).searchParams.get("signal"));
  await page.reload();
  await page
    .getByRole("button", { name: /^Rank 02,/, pressed: true })
    .waitFor();
  await b("Investigate").click();
  await page.getByRole("heading", { name: "Case explorer" }).waitFor();
  await page.goBack();
  await second.waitFor();
  await b(/^Search & filters/).tap();
  await page.getByLabel("Signal filter").selectOption({ index: 1 });
  await page.getByLabel("Find a transition").fill("no-such-record-99");
  await b("Show all transitions").click();
  await first.waitFor();
  long = true;
  await page.goto(url);
  await page.reload();
  await page.getByRole("heading", { name: /AAAAA/ }).waitFor();
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 910 });
    await bounds();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Stacks, long labels, touch, keyboard, overlap, no results, deep link, history passed",
  );
} finally {
  await browser.close();
}
