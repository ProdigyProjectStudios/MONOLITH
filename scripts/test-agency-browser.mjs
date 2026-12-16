import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { serveExport } from "./serve-test-export.mjs";

const server = await serveExport(path.resolve("dist"));
const origin = "http://127.0.0.1:" + server.address().port;
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const webgl = process.env.MONOLITH_2D !== "1";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: [
    "--disable-dev-shm-usage",
    ...(webgl
      ? ["--enable-unsafe-swiftshader", "--disable-gpu-compositing"]
      : ["--disable-webgl", "--disable-gpu"]),
  ],
});
try {
  for (const width of [1440, 390, 1024, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === origin)
        return route.continue();
      errors.push("External request");
      return route.abort();
    });
    page.setDefaultTimeout(60000);
    const button = (name) => page.getByRole("button", { name, exact: true });
    const click = (name) => button(name).click();
    const check = async (phase) => {
      const size = await page.evaluate(() => [
        document.documentElement.clientWidth,
        document.documentElement.scrollWidth,
      ]);
      assert.ok(size[1] <= size[0] + 1, phase + " " + size.join("/"));
      if (out && (width === 1440 || width === 390))
        await page.screenshot({
          path: path.join(out, width + "-" + phase + ".png"),
          fullPage: false,
        });
      assert.deepEqual(errors, []);
    };
    try {
      await page.goto(origin + "/#overview");
      await page.getByRole("region", { name: "Intelligence feed" }).waitFor();
      await check("overview");
      if (width >= 1011) await click("Executive");
      else {
        await click("More workspaces");
        await click("Executive intelligence");
      }
      await button("Agency portfolio").waitFor();
      if (webgl) {
        const node = page.getByRole("button", {
          name: /Finance, .*events.*Inspect/,
        });
        await node.click();
        await button("Inspect in topology").waitFor();
      }
      await check("executive");
      await button("Evidence").first().click();
      await page.getByRole("dialog").waitFor();
      await click("Close detail");
      await click("Agency portfolio");
      await button("Compare schedules").waitFor();
      if (webgl) {
        await page
          .getByRole("button", { name: /Planning, .*active h.*Inspect/ })
          .click();
        await page.getByText(/Planning · .*review windows/).waitFor();
      }
      await check("portfolio");
      await click("90-second walkthrough");
      await click("Reset walkthrough");
      await click("Close walkthrough");
      await button("Inspect evidence").first().click();
      await page.getByText("Discovery transcript", { exact: true }).waitFor();
      if (webgl) await page.locator('[data-renderer="webgl"]').waitFor();
      await check("evidence");
      await click("Simulate delivery");
      const comparison = page
        .locator('details > summary > span[aria-hidden="true"]')
        .first();
      const lane = await comparison.boundingBox();
      assert.ok(
        lane && lane.width >= 60,
        "Collapsed schedule comparison at " + width,
      );
      await check("simulation");
      await page
        .getByRole("slider", { name: /Review window/ })
        .press("ArrowLeft");
      await click("Apply & review");
      await page.getByLabel("Simulate one sitemap timeout").check();
      await click("Generate launch package");
      await button("Approve scope").waitFor();
      const outputs = page.getByRole("group", { name: "Launch outputs" });
      assert.ok(
        (await outputs.boundingBox()).width >= 185,
        "Collapsed outputs at " + width,
      );
      await check("execution");
      if (width === 1440 || width === 390) {
        await click("Approve scope");
        await click("Approve cost");
        await click("Approve version");
        await click("Retry step");
        await click("Approve version");
        await page.getByRole("button", { name: /Sitemap.*approved/ }).waitFor();
        await page.reload();
        await click("Execution");
        const draft = page.getByLabel("Output draft");
        await page
          .getByRole("button", { name: /Positioning.*approved/ })
          .click();
        await draft.fill("A new direction for York families.");
        await click("Save new version");
        await page.getByRole("button", { name: /Sitemap.*approved/ }).waitFor();
        await page
          .getByRole("button", { name: /Cost & changes.*draft/ })
          .click();
        await click("Approve cost");
        await click("Approve version");
        // The previous draft also has a rejection field until its approval
        // commits. Only enter feedback once the intended version is active.
        await page
          .getByRole("heading", { name: /Development brief v1 · draft/i })
          .waitFor();
        await page
          .getByLabel("Rejection reason")
          .fill("Include keyboard checks");
        await click("Reject");
        await page.getByText(/Feedback · Include/).waitFor();
        await draft.fill(
          (await draft.inputValue()) + "\nConfirm keyboard checks.",
        );
        await click("Save new version");
        await page
          .getByRole("button", { name: /Cost & changes.*draft/ })
          .click();
        await click("Approve cost");
        for (let i = 0; i < 8; i++) await click("Approve version");
        await click("Approve communication");
        await click("Approve client review");
        assert.ok(await button("Approve launch").isDisabled());
        for (const box of await page.getByRole("checkbox").all())
          await box.check();
        await click("Approve launch");
        await page.getByText(/Launch approved in sandbox/).waitFor();
        await click("Run history");
        await page.getByText(/Human approval.*Client email.*Gmail/).waitFor();
        await check("history");
        await page.getByLabel("Agency project").selectOption("fern");
        await click("Execution");
        await button("Generate launch package").waitFor();
        await page.getByLabel("Agency project").selectOption("alder");
        await click("Reset run");
        await click("Erase this project run");
        await button("Generate launch package").waitFor();
      }
      console.log(width, "px passed");
    } catch (error) {
      console.error(
        errors,
        (await page.locator("body").innerText()).slice(-1300),
      );
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
