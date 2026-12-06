import assert from "node:assert/strict";
import path from "node:path";
import { chromium } from "playwright-core";
import { serveExport } from "./serve-test-export.mjs";

const server = await serveExport(path.resolve("dist"));
const origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--no-sandbox","--enable-unsafe-swiftshader"],
});
try {
  for (const width of [1440, 1024, 390, 320]) {
    const touch = width < 600;
    const page = await browser.newPage({
      viewport: {width, height: 840}, hasTouch: touch, reducedMotion: touch ? "reduce" : "no-preference",
    });
    await page.goto(origin + "/#overview");
    const dock = page.getByRole("navigation", {name: "Primary sections"});
    const handle = dock.locator("button[aria-controls]");
    const map = dock.getByRole("button", {name: "Business map",exact:true});
    const state = () => dock.getAttribute("data-mode");
    await page.getByRole("region", {name:"Intelligence feed"}).waitFor();
    assert.equal(await state(), "closed");
    assert.equal(await map.count(), 0);
    const closedTrigger = await handle.boundingBox();
    if (touch) {
      await handle.tap();
    } else {
      await handle.hover();
      await map.hover();
      assert.equal(await state(), "preview");
      await page.mouse.move(10, 400);
      await page.waitForFunction(el => el.dataset.mode === "closed",await dock.elementHandle());
      await handle.click();
      await page.mouse.move(10, 450);
      await page.waitForTimeout(300);
    }
    assert.equal(await state(), "pinned");
    const tray = dock.locator("[id]");
    const bounds = await tray.boundingBox();
    assert(bounds.x >= 0 && bounds.x + bounds.width <= width);
    const trigger = await handle.boundingBox();
    assert.deepEqual(trigger, closedTrigger, "expanding the shell must keep its trigger stationary");
    assert(Math.abs(trigger.x + trigger.width / 2 - await page.evaluate(() => document.body.clientWidth / 2)) < 2);
    assert(trigger.y + trigger.height >= 820 && bounds.y + bounds.height <= trigger.y + 1);
    const buttons = await tray.getByRole("button").evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
    assert.equal(buttons.length, 4);
    assert(buttons.every(y => Math.abs(y - buttons[0]) < 1));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.MONOLITH_QA_OUTPUT)
      await page.screenshot({path:path.join(process.env.MONOLITH_QA_OUTPUT,"switcher-" + width + ".png")});
    if (touch) await map.tap(); else await map.click();
    await page.waitForURL("**/#business-map");
    assert.equal(await state(), "pinned");
    await handle.click();
    assert.equal(await state(), "closed");
    await handle.focus();
    await handle.press("ArrowUp");
    assert(await dock.evaluate(el => el.contains(document.activeElement) && !document.activeElement.hasAttribute("aria-expanded")));
    assert(await map.evaluate(el => el === document.activeElement));
    await page.keyboard.press("ArrowRight");
    assert(await dock.getByTitle("Process explorer").evaluate(el => el === document.activeElement));
    await page.keyboard.press("ArrowLeft");
    assert(await map.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Escape");
    assert.equal(await state(), "closed");
    assert(await handle.evaluate(el => el === document.activeElement));
    await handle.click();
    await page.getByRole("button", {name: /^MONOLITH overview,/}).click();
    assert.equal(await state(), "closed");
    await page.close();
    console.log("Passed workspace disclosure, pin, navigation, dismissal and bounds at", width);
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
