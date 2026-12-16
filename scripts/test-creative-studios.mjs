/** Read-only regression against the disposable seeded team demo. */
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:3000";
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const team = await (await fetch(origin + "/api/team")).json();
assert.equal(team.identity.role, "demo");
const project = team.projects.find(
  (p) =>
    p.nodes.brand.state === "review" &&
    !p.nodes.copy.ready &&
    !p.nodes.copy.versions.length,
);
assert.ok(
  project,
  "Use a seeded team demo with a brand draft and locked page copy",
);
const url = (step) =>
  origin +
  "/?agency=team&view=Execution&project=" +
  encodeURIComponent(project.id) +
  "&step=" +
  step +
  "#agency-operations";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 960 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400)
      errors.push(new URL(r.url()).pathname + " " + r.status());
  });
  await page.route("**/*", (route) => {
    const request = route.request(),
      u = new URL(request.url());
    if (
      u.origin !== origin ||
      (u.pathname.startsWith("/api/team") && request.method() !== "GET")
    ) {
      errors.push(request.method() + " " + u.pathname);
      return route.abort();
    }
    return route.continue();
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  async function capture(label, region, widths = [1440, 1024, 768, 390, 320]) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 });
      await page.getByRole("region", { name: region }).evaluate(async (el) => {
        await document.fonts.ready;
        window.scrollBy(
          0,
          el.getBoundingClientRect().top - (innerWidth < 600 ? 170 : 130),
        );
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      assert.ok(
        overflow <= 1,
        label + " overflow " + overflow + " at " + width,
      );
      assert.deepEqual(errors, []);
      if (out)
        await page.screenshot({
          path: path.join(out, width + "-" + label + ".png"),
        });
    }
    console.log(label, widths.join(", "));
    await page.setViewportSize({ width: 1440, height: 960 });
  }
  await page.goto(url("brand"));
  await page.getByLabel("Try a headline").fill("Know where you stand.");
  await capture("identity", "Brand studio");
  await click("Stationery");
  await capture("stationery", "Brand studio", [1440, 320]);
  await click("Compare directions");
  await capture("directions", "Brand studio", [1440, 390]);
  await page.goto("about:blank");
  await page.goto(url("copy"));
  await click("About");
  await click("always");
  const field = page.getByLabel("Edit page 2");
  assert.equal(
    await field.evaluate((el) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    ),
    "always",
  );
  await capture("writing", "Editorial desk");
  await field.fill("Book a call with our team.");
  await click("Phone preview");
  await capture("proof", "Editorial desk", [1440, 320]);
  assert.equal(await page.getByLabel("Editable draft").count(), 0);
  await click("Reset sample");
  assert.match(await field.inputValue(), /always/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
