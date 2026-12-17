import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = await mkdtemp(join(tmpdir(), "monolith-tour-")),
  file = join(dir, "review.html");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-dev-shm-usage"],
});
try {
  execFileSync(process.execPath, ["scripts/build-owner-tour.mjs", file]);
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("request", (r) => {
    if (!/^(file|data):/.test(r.url())) errors.push(r.url());
  });
  await page.clock.install();
  await page.setContent(await readFile(file, "utf8"));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode()));
  });
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width > 900 ? 900 : 840 });
    for (let i = 0; i < 9; i++) {
      assert.equal(await page.locator("nav [aria-current]").count(), 1);
      assert.ok(await page.locator("#screen img").nth(i).isVisible());
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        width + " scene " + i,
      );
      if (process.env.MONOLITH_QA_OUTPUT && i === 2)
        await page.screenshot({
          path: join(process.env.MONOLITH_QA_OUTPUT, width + "-tour.png"),
        });
      await page.keyboard.press("ArrowRight");
    }
    await page.locator("#screen").click();
    assert.equal(
      await page.locator("#screen").getAttribute("aria-expanded"),
      "true",
    );
    await page.keyboard.press("Escape");
    assert.equal(
      await page.locator("#screen").getAttribute("aria-expanded"),
      "false",
    );
    console.log("Offline tour · 9 screens ·", width);
  }
  await page.locator("#play").click();
  for (let i = 0; i < 9; i++) await page.clock.fastForward(10000);
  assert.equal(await page.locator("h1").innerText(), "The twentieth hour.");
  assert.equal(await page.locator("#next").innerText(), "Restart");
  await page.locator("#next").click();
  assert.equal(await page.locator("h1").innerText(), "Ten days late.");
  assert.deepEqual(errors, []);
  // Optional 16:9 presentation frames. Show only the chapter markers in the footer.
  if (process.env.MONOLITH_TOUR_FRAMES) {
    const out = process.env.MONOLITH_TOUR_FRAMES;
    await mkdir(out, { recursive: true });
    const deck = await browser.newPage({
      viewport: { width: 1536, height: 864 },
      deviceScaleFactor: 1.25,
      reducedMotion: "reduce",
    });
    await deck.setContent(await readFile(file, "utf8"));
    await deck.addStyleTag({
      content:
        "footer>button{display:none} footer{justify-content:center} nav{max-width:none} nav button[aria-current]{background:none}",
    });
    await deck.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    for (let i = 1; i <= 9; i++) {
      assert.ok(
        await deck.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
      );
      await deck.screenshot({ path: join(out, "0" + i + ".png") });
      await deck.keyboard.press("ArrowRight");
    }
  }
} finally {
  await browser.close();
  await rm(dir, { recursive: true, force: true });
}
