import assert from "node:assert/strict";
import path from "node:path";
import { chromium } from "playwright-core";
import { serveExport } from "./serve-test-export.mjs";

const server = await serveExport(path.resolve("dist")),
  origin = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  // Test DOM motion independently from software GPU rendering. WebGL is covered
  // by the field/map suites; its 2D fallback keeps timing checks deterministic.
  args: ["--no-sandbox", "--disable-webgl"],
});
const routes = [
  "Overview",
  "Business map",
  "Process explorer",
  "Opportunities",
  "Technical blueprint",
  "Intelligence studio",
  "Continuous intelligence",
  "Agent activity",
  "Data sources",
];
try {
  for (const [width, mode] of [
    [1360, "no-preference"],
    [390, "no-preference"],
    [390, "reduce"],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 650 },
      reducedMotion: mode,
    });
    await context.addInitScript(() => {
      window.motionLog = [];
      window.exits = [];
      new MutationObserver((records) => {
        for (const { target } of records) {
          if (
            target instanceof HTMLElement &&
            target.dataset.motionPhase === "exit"
          ) {
            for (const animation of target.getAnimations({ subtree: true }))
              record(animation.animationName || animation.id);
            window.exits.push({
              kind: target.dataset.motionSurface,
              inert: target.inert,
              route: document.querySelector(".shell")?.dataset.workspace,
            });
          }
        }
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-motion-phase"],
      });
      function record(name) {
        if (name?.startsWith("workspace-"))
          window.motionLog.push({
            name,
            route: document.querySelector(".shell")?.dataset.workspace,
            y: window.scrollY,
          });
      }
      document.addEventListener(
        "animationstart",
        (event) => record(event.animationName),
        true,
      );
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args);
        record(animation.id);
        if (animation.id === "workspace-page-enter") {
          const entry = window.motionLog.at(-1);
          entry.duration = animation.effect.getTiming().duration;
          entry.delay = animation.effect.getTiming().delay;
          entry.fill = animation.effect.getTiming().fill;
          entry.properties = Object.keys(args[0][0]).sort();
        }
        return animation;
      };
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await context.route("**/*", (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    );
    const moving = mode === "no-preference";
    for (const label of routes) {
      console.log("Checking", width, mode, label);
      const hash = label.toLowerCase().replaceAll(" ", "-");
       if (label === routes[0]) {
         await page.goto(origin + "/?motion-check=" + hash + "#" + hash);
       } else {
         // Exercise real in-app page switching, not a new document each time.
         await page.getByRole("button", { name: "Search workspace", exact: true }).click();
         const command = page.getByRole("dialog", { name: "Search workspace" });
         await command.getByRole("textbox").fill(label);
         await command.getByRole("button", { name: label + " View", exact: true }).click();
       }
      const shell = page.locator('.shell[data-workspace="' + label + '"]');
      await shell
        .locator(".page-content section")
        .first()
        .waitFor({ timeout: 60000 });
      if (label === "Continuous intelligence")
        await page
          .getByRole("heading", { name: "Change monitor" })
          .waitFor({ timeout: 60000 });
      if (moving) {
        await page.waitForFunction(
          (l) =>
            window.motionLog.some(
               (x) => x.route === l && x.name === "workspace-heading-in",
            ),
          label,
        );
         await page.waitForFunction(
           (l) => window.motionLog.some(x => x.route === l && x.name === "workspace-page-enter"),
           label,
         );
         const entrances = await page.evaluate(
           (l) => window.motionLog.filter(x => x.route === l && x.name === "workspace-page-enter"),
           label,
         );
         assert(entrances.length >= 1 && entrances.length <= 7, label + " bounded entrance groups");
         for (const entry of entrances) {
           assert.deepEqual(entry.properties, ["opacity", "translate"], "compositor-only properties");
           assert(entry.duration + entry.delay <= 750, "brief bounded stagger");
           assert.equal(entry.fill, "backwards", "no persistent post-animation styles");
         }
         await page.waitForFunction(() =>
           document.querySelector(".page-content").getAnimations({subtree:true})
             .every(a => a.id !== "workspace-page-enter" || a.playState === "finished"),
         );
        if (label === "Overview") {
          const cards = shell.getByRole("region", { name: "Intelligence feed" }).getByRole("article");
          assert.equal(await cards.count(), 3);
          if (width > 900) {
            const bounds = await cards.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
            assert(bounds.every(r => Math.abs(r.top - bounds[0].top) < 1 && Math.abs(r.width - bounds[0].width) < 1));
          }
          const focus = cards.nth(1).getByRole("button", { name: /Focus repeated work/ });
          await focus.click();
          assert.equal(await focus.getAttribute("aria-pressed"), "true");
          assert.equal(await cards.nth(1).getByRole("heading").innerText(), "Duplicate data entry");
          await focus.click();
          await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
        }
         await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
         assert.equal(await page.evaluate((l) =>
           window.motionLog.filter(x => x.route === l && x.name === "workspace-page-enter").length,
           label,
         ), entrances.length, label + " does not replay on interaction or scroll");
      }
       assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
         label + " does not overflow");
       if (label === "Overview") {
       await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      const opener = page.getByRole("button", {
        name: "Search workspace",
        exact: true,
      });
      await opener.click();
      const search = page.getByRole("dialog", { name: "Search workspace" });
      await search.getByRole("textbox").waitFor();
      await page.keyboard.press("Escape");
      await page
        .locator('[data-motion-surface="search"]')
        .waitFor({ state: "detached" });
      assert(
        await opener.evaluate((e) => e === document.activeElement),
        label + " search focus return",
      );
      await opener.click();
      await search.getByRole("textbox").fill("Refund routing");
      await search.getByRole("button", { name: /Refund routing/ }).click();
      const drawer = page.getByRole("dialog", {
        name: "Refund routing",
        exact: true,
      });
      await drawer.waitFor();
      await drawer.getByRole("button", { name: "Close detail" }).click();
      if (moving) {
        assert(
          await page.evaluate(
            (l) =>
              window.exits.some(
                (x) => x.kind === "drawer" && x.route === l && x.inert,
              ),
            label,
          ),
          label + " exit cannot receive input",
        );
      }
      await page
        .locator('[data-motion-surface="drawer"]')
        .waitFor({ state: "detached" });
      if (moving) {
        const names = await page.evaluate(
          (l) =>
            window.motionLog.filter((x) => x.route === l).map((x) => x.name),
          label,
        );
        for (const name of [
          "workspace-drawer-in",
          "workspace-drawer-out",
          "workspace-surface-in",
          "workspace-surface-out",
        ])
          assert(names.includes(name), label + " " + name);
      }
       }
    }
     if (moving) {
       await page.evaluate(() => { window.motionLog = []; location.hash = "business-map"; });
       const views = page.getByRole("group", { name: "Map view" });
       await views.getByRole("button", { name: "Operational twin" }).click();
       await page.locator('.page-content[data-entry-key="twin"]').waitFor();
       const stage = await page.locator(".page-content").elementHandle();
       await views.getByRole("button", { name: "System topology" }).click();
       await page.locator('.page-content[data-entry-key="topology"]').waitFor();
       assert(await stage.evaluate(el => el === document.querySelector(".page-content")), "map stage stays mounted");
       await page.goBack();
       await page.locator('.page-content[data-entry-key="twin"]').waitFor();
       await page.goForward();
       await page.locator('.page-content[data-entry-key="topology"]').waitFor();
       assert.equal(await page.locator(".page-content").count(), 1, "no retained exiting page");
       await page.waitForFunction(() => document.querySelector(".page-content")
         .getAnimations({subtree:true}).every(a => a.id !== "workspace-page-enter" || a.playState === "finished"));
       const beforeFilter = await page.evaluate(() => window.motionLog.filter(x => x.name === "workspace-page-enter").length);
       const picker = page.getByLabel("Inspect system", { exact: true });
       const second = await picker.locator("option").nth(1).getAttribute("value");
       await picker.selectOption(second ?? {index:1});
       assert.equal(await page.evaluate(() => window.motionLog.filter(x => x.name === "workspace-page-enter").length),
         beforeFilter, "data selection does not replay entrances");

       // Cancel a running entrance through the OS preference and leave no hidden styles.
       await page.evaluate(() => { location.hash = "opportunities"; });
       await page.locator('.shell[data-workspace="Opportunities"] .page-content').waitFor();
       await page.emulateMedia({ reducedMotion: "reduce" });
       await page.waitForFunction(() => document.querySelector(".page-content")
         .getAnimations({subtree:true}).every(a => a.id !== "workspace-page-enter"));
       assert(await page.locator(".page-content").evaluate(el =>
         [...el.querySelectorAll("section")].every(section => getComputedStyle(section).opacity === "1")),
       "preference cancellation leaves content visible");
       await page.emulateMedia({ reducedMotion: mode });
     }
     // Reopening during exit must cancel the pending removal.
    await page.keyboard.press("Control+k");
    await page
      .getByRole("textbox", { name: "Search views and opportunities" })
      .waitFor();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Control+k");
    await page.waitForTimeout(320);
    assert.equal(
      await page.getByRole("dialog", { name: "Search workspace" }).count(),
      1,
    );
    await page.keyboard.press("Escape");
    await page.goto(origin + "/#intelligence-studio");
    await page
      .getByRole("button", { name: "Live run archive", exact: true })
      .click();
    const archive = page.getByRole("dialog", { name: "Live run archive" });
    await archive.waitFor();
    await page.keyboard.press("Escape");
    await page
      .locator('dialog[data-motion-surface="dialog"]')
      .waitFor({ state: "detached" });
    await page.goto(origin + "/#data-sources");
    const source = page.locator(".source-row").first();
    await source.click();
    await page.locator(".detail-section[data-motion-surface=side]").waitFor();
    await source.click();
    await page
      .locator(".detail-section[data-motion-surface=side]")
      .waitFor({ state: "detached" });
    if (!moving)
      assert.deepEqual(await page.evaluate(() => window.motionLog), []);
    assert.deepEqual(errors, []);
    console.log(
      "Verified nine workspaces, focus, interrupted exit, native dialog and side inspector",
      width,
      mode,
    );
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
