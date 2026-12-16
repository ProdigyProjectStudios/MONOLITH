import { chooseView } from "./team-menu.mjs";
/** Read-only verification against the seeded disposable team demo. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3000";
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
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(45000);
  const errors = [],
    seen = new Set();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.pathname.startsWith("/api/")) {
      if (!response.ok()) errors.push(url.pathname + " " + response.status());
      else seen.add(url.pathname);
    }
  });
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  const button = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const check = async (stage) => {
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
    console.log(stage, width, webgl ? "WebGL" : "2D");
  };
  const surface = webgl
    ? 'canvas[role="img"][aria-label$="inspect a node"]'
    : "[data-topology-field]";
  const rendered = async (label) => {
    const region = page.getByRole("region", { name: label });
    const selector = region.getByLabel(
      "Inspect " + label.toLowerCase() + " as a list",
    );
    await selector.scrollIntoViewIfNeeded();
    await region.locator(surface).waitFor();
    if (webgl) {
      await region.locator('button[aria-label$=". Inspect"]').first().waitFor();
      assert.ok(
        await region.locator(surface).evaluate((canvas) => {
          const context = canvas.getContext("webgl2");
          return context && !context.isContextLost();
        }),
      );
    }
    return { region, selector };
  };
  await page.goto(origin + "/#executive-intelligence");
  await page.getByText("Throughput", { exact: true }).first().waitFor();
  await button(/Birch & Reed Law.*due/).waitFor();
  for (const route of ["workspace", "records", "report", "team"])
    assert.ok(seen.has("/api/" + route), route);
  await check("executive");
  const metrics = await rendered("Measured operations");
  await metrics.selector.press("ArrowDown");
  await button("Inspect in topology").waitFor();
  await button("Team workspace").press("Enter");
  await page
    .getByRole("heading", { name: "Birch & Reed Law", exact: true })
    .waitFor();
  const field = await rendered("Team capacity");
  const expand = field.region.getByRole("button", {
    name: "Expand visualisation",
  });
  const canvas = field.region.locator(surface);
  const compact = await canvas.boundingBox();
  await expand.press("Enter");
  await field.selector.selectOption("Content");
  await button("Open Search strategy").waitFor();
  await page.waitForFunction(
    ([selector, h]) =>
      document.querySelector(selector)?.getBoundingClientRect().height > h,
    [surface, compact.height],
  );
  await field.region.evaluate((el) =>
    window.scrollBy(0, el.getBoundingClientRect().top - 60),
  );
  await check("capacity");
  await button("Compact view").press("Enter");
  await button("Open Search strategy").press("Enter");
  await page.getByRole("heading", { name: "Search strategy" }).waitFor();
  await button(/Open Sitemap/).waitFor();
  await chooseView(page, "Portfolio");
  await page.getByText("Guide me through Birch & Reed Law").click();
  await button("Find strategy work").press("Enter");
  await page.getByRole("heading", { name: "My Work" }).waitFor();
  assert.equal(
    await page.getByLabel("Specialist workspace").inputValue(),
    "Brand strategy & positioning",
  );
  await button(/^Reviews ·/).press("Enter");
  await page.reload();
  await button(/^Discovery brief Birch/).waitFor();
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page
      .getByRole("region", { name: "My Work" })
      .evaluate((el) =>
        window.scrollBy(0, el.getBoundingClientRect().top - 65),
      );
    await check("inbox");
  }
  await button(/^Discovery brief Birch/).press("Enter");
  await page.getByLabel("Editable draft").waitFor();
  await check("discovery");
  await button("← Workspace metrics").click();
  const projects = page.getByRole("combobox", {
    name: "Projects by deadline risk",
  });
  await projects.waitFor();
  await projects.selectOption({ index: 1 });
  await page
    .getByText(/Nia Webb · due/)
    .last()
    .waitFor();
  await projects.selectOption({ index: 0 });
  await page
    .getByText(/Alex Taylor · due/)
    .last()
    .waitFor();
  await check("executive");
} finally {
  await browser.close();
}
