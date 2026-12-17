// Run against the local, seeded team demo. Forecast experiments are read-only.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:" + Number(process.env.MONOLITH_TEST_PORT || 3000);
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
  const group = page.getByRole("group", { name: "Open project forecasts" });
  const board = page.getByRole("region", { name: "Delivery decisions" });
  const press = async (name) => {
    const btn = group.getByRole("button", { name });
    await btn.press("Enter");
    await group.getByRole("button", { name, pressed: true }).waitFor();
  };
  await page.goto(origin + "/#executive-intelligence");
  await group.waitFor();
  assert.match(await group.innerText(), /£5,990/);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });
    const capture = async (label) => {
      await group.evaluate((el) =>
        window.scrollTo(
          0,
          innerWidth < 1100 ? el.getBoundingClientRect().top + scrollY - 64 : 0,
        ),
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      assert.ok(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth + 1,
        ),
        width + " " + label,
      );
      if (out)
        await page.screenshot({
          path: path.join(out, width + "-" + label + ".png"),
        });
      assert.deepEqual(errors, []);
    };
    const map = page.getByRole("region", { name: "Portfolio review map" });
    await map.getByRole("button", { name: /Inspect stage 1 · Birch/ }).click();
    await map.getByRole("heading", { name: "Discovery brief" }).waitFor();
    await map.evaluate((el) =>
      window.scrollBy(0, el.getBoundingClientRect().top - 98),
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (out)
      await page.screenshot({
        path: path.join(out, width + "-review-map.png"),
      });
    await press(/^Deadline risk/i);
    await board
      .getByRole("button", { name: "Test approval windows" })
      .waitFor();
    await capture("risk");
    await board.getByRole("button", {name: "Test approval windows"}).click();
    await board.locator("summary").filter({hasText:/^Explain /}).first().click();
    await board.getByText(/The window changes elapsed time only/).waitFor();
    await board.getByRole("button", {name: "Close trial"}).click();
    await press(/^Cost overruns/i);
    await capture("overrun");
    assert.match(await board.innerText(), /£120 over/i);
    await press(/^Active hours/i);
    await capture("hours");
    assert.match(await board.innerText(), /10 h under/i);
    if (width < 600) {
      const picker = board.getByRole("combobox", {
        name: "Projects by active hours",
      });
      await picker.selectOption({ index: 2 });
      assert.match(await board.innerText(), /1 h above baseline/i);
    }
    await press(/^Forecast profit/i);
    await capture("profit");
    const slider = board.getByLabel("Additional active hours");
    await slider.fill("19");
    assert.match(await board.innerText(), /£50 profit/i);
    await board
      .getByRole("button", { name: /Loss starts at \+20 h/i })
      .press("Enter");
    assert.equal(await slider.inputValue(), "20");
    const offset = await slider.evaluate((input) => {
      const marker = input.previousElementSibling.getBoundingClientRect();
      const track = input.getBoundingClientRect();
      return marker.left + marker.width / 2 - (track.left + track.width / 2);
    });
    assert.ok(Math.abs(offset) <= 1, "Loss marker is off centre at " + width);
    await capture("loss");

    assert.match(await board.innerText(), /£10 loss/i);
    await board.getByRole("button", { name: /reset hours/i }).press("Enter");
    assert.equal(await slider.inputValue(), "0");
    assert.match(await board.innerText(), /£1,190 profit/i);
    await slider.press("End");
    assert.equal(await slider.inputValue(), "40");
    await press(/^Active hours/i);
    await press(/^Forecast profit/i);
    assert.equal(await slider.inputValue(), "0");
    assert.deepEqual(errors, []);
    console.log("Executive forecasts passed at", width);
  }
  // Verify the effective lens selection as well as a manually selected project.
  for (const manual of [false, true]) {
    await press(/^Cost overruns/i);
    const picker = board.getByRole("combobox", { name: /Projects by cost/i });
    if (manual) await picker.selectOption({ index: 1 });
    const id = await picker.inputValue();
    await page
      .getByRole("button", { name: "Team workspace", exact: true })
      .press("Enter");
    await page.getByRole("region", { name: "Portfolio outlook" }).waitFor();
    assert.equal(await page.getByLabel("Team project").inputValue(), id);
    assert.equal(new URL(page.url()).searchParams.get("project"), id);
    await page.goBack();
    await board.waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Executive project carried into Team Portfolio.");
} finally {
  await browser.close();
}
