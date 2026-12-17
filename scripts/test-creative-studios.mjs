/** Read-only regression against the disposable seeded team demo. */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:" + Number(process.env.MONOLITH_TEST_PORT || 3000);
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const team = await (await fetch(origin + "/api/team")).json();
assert.equal(team.identity.role, "demo");
const project = team.projects.find(
  (p) =>
    ["review", "approved"].includes(p.nodes.brand.state) &&
    !p.nodes.copy.ready &&
    !p.nodes.copy.versions.length,
);
assert.ok(
  project,
  "Use a seeded team demo with a brand version and locked page copy",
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
      if (region === "Website proof") {
        // A sandboxed frame has its own layout and paint cycle. Check the
        // actual document after each viewport change, including the phone.
        const frame = page.frameLocator("iframe");
        const bounds = await page.locator("iframe").boundingBox();
        await frame.locator("h1").waitFor();
        const layout = await frame
          .locator("body")
          .evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
        assert.ok(
          Math.abs(layout[0] - bounds.width) < 2 && layout[1] <= layout[0] + 1,
          label + " frame " + layout,
        );
        // Allow Chromium to composite the isolated frame into the parent capture.
        if (out) await page.waitForTimeout(500);
      }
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
  const costPanel = page.getByRole("region", { name: "Studio costs" });
  const costs = page.getByText("Cost of a revision", { exact: true });
  await costs.click();
  const active = costPanel.getByRole("slider", {
    name: "Additional active hours",
  });
  const design = project.commercial.rows.find((r) => r.department === "Design");
  assert.ok(design);
  await active.press("ArrowRight");
  await active.press("ArrowRight");
  const pounds = (n) =>
    n
      .toLocaleString("en-GB", { style: "currency", currency: "GBP" })
      .replace(/\.00$/, "");
  assert.ok(
    (await costPanel.innerText()).includes(
      pounds(2 * design.rate) + " extra cost",
    ),
  );
  if (design.forecast_saved === 2)
    await costPanel.getByText(/brings the department to baseline/).waitFor();
  await active.press("ArrowRight");
  if (design.forecast_saved === 2)
    await costPanel.getByText(/Design would be 1 h above baseline/).waitFor();
  await capture("revision", "Studio costs", [1440, 768, 320]);
  await costPanel.getByRole("button", { name: "Reset hours" }).click();
  assert.equal(await active.inputValue(), "0");
  await costs.click();
  await page.getByLabel("Try a headline").fill("Know where you stand.");
  await page.getByLabel("Background colour").fill("#ffffff");
  await page.getByLabel("Primary ink").fill("#eeeeee");
  await page.getByLabel("Accent colour").fill("#d69670");
  await click("Adjust ink to AA");
  await page.getByText(/Passes AA for normal text/).waitFor();
  const exportFile = page.waitForEvent("download");
  await click("Export concept");
  const concept = JSON.parse(
    await readFile(await (await exportFile).path(), "utf8"),
  );
  assert.equal(concept.colours.accent, "#D69670");
  assert.equal(concept.status, "Concept");
  await click("Reset palette");
  await capture("identity", "Brand studio");
  await click("Moodboard");
  await page.getByText("Type, voice & positioning", { exact: true }).click();
  await page.getByLabel("Type pairing").selectOption("Italic");
  await page
    .getByLabel("Positioning hypothesis")
    .fill(
      "Clear costs and a first conversation for families comparing legal services.",
    );
  await page.getByLabel("Try a headline").fill("Start with a clear answer.");
  await page
    .getByLabel("Voice direction")
    .fill("A warm invitation. Use plain words and short sentences.");
  await page.getByText("Type, voice & positioning", { exact: true }).click();
  await capture("moodboard", "Brand studio");
  const guide = page.waitForEvent("download");
  await click("Brand guidelines");
  const html = await readFile(await (await guide).path(), "utf8");
  assert.match(html, /Start with a clear answer/);
  assert.match(html, /Clear costs/);
  assert.match(html, /Italic headlines/);
  assert.doesNotMatch(html, /<script/i);
  await click("Stationery");
  await capture("stationery", "Brand studio", [1440, 320]);
  await page
    .locator("summary")
    .filter({ hasText: "Positioning comparison" })
    .click();
  await page
    .getByLabel("Compare with another positioning statement")
    .fill("Clear answers about legal services.");
  await page.getByText("clear · legal · services", { exact: true }).waitFor();
  await page
    .locator("summary")
    .filter({ hasText: "Positioning comparison" })
    .click();
  await click("Modern");
  await page.getByLabel("Try a headline").fill("Know the cost upfront.");
  await click("Organic");
  await page.getByLabel("Try a headline").fill("We start by listening.");
  await click("Editorial");
  assert.equal(
    await page.getByLabel("Try a headline").inputValue(),
    "Start with a clear answer.",
  );
  await click("Compare directions");
  await capture("directions", "Brand studio");
  if ((project.nodes.brand.alternatives?.length ?? 0) >= 3) {
    await click("Latest saved per style");
    await page
      .getByRole("button", { name: "Preview saved direction 1" })
      .waitFor();
  }
  await click("Moodboard");
  assert.equal(
    await page.getByRole("group", { name: "Identity moodboard" }).count(),
    3,
  );
  await capture("boards", "Brand studio", [1440, 320]);
  await click("Stationery");
  await capture("stationery-comparison", "Brand studio", [1440, 390]);
  await page.goto("about:blank");
  await page.goto(url("copy"));
  await click("About");
  assert.equal(await costs.count(), 0, "Practice must not show project costs");
  await click("always");
  const field = page.getByLabel("Edit page 2");
  assert.equal(
    await field.evaluate((el) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    ),
    "always",
  );
  const audit = page.getByRole("button", { name: /Review all pages/ });
  await audit.click();
  await capture("page-review", "Editorial desk");
  await page
    .getByRole("button", { name: /Our advisers always find a solution/ })
    .click();
  assert.equal(
    await field.evaluate((el) =>
      el.value.slice(el.selectionStart, el.selectionEnd),
    ),
    "Our advisers always find a solution.",
  );
  await audit.click();
  const baseline = await field.inputValue();
  const phrase = page.getByLabel("Refine selection");
  await phrase.fill("We can talk through your choices.");
  await page.getByText("Proposed edit · Preview only").waitFor();
  await page
    .getByRole("paragraph")
    .filter({ hasText: /We can talk through your choices\. Tell us/ })
    .waitFor();
  assert.equal(await field.inputValue(), baseline);
  await capture("passage", "Editorial desk", [1440, 768, 390, 320]);
  if (out) {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page
      .getByRole("region", { name: "Passage refinement" })
      .evaluate((el) =>
        window.scrollBy(0, el.getBoundingClientRect().bottom - 880),
      );
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, "1440-redline.png") });
  }
  await click("Apply to draft");
  assert.equal(
    await field.inputValue(),
    baseline.replace(
      "Our advisers always find a solution.",
      "We can talk through your choices.",
    ),
  );
  await click("Undo passage edit");
  assert.equal(await field.inputValue(), baseline);
  await field.fill("Ask us. Ask us.");
  await audit.click();
  await click("Edit sentence 2 · 2 words");
  assert.equal(await field.evaluate((el) => el.selectionStart), 8);
  await phrase.fill("Book a call.");
  await click("Apply to draft");
  assert.equal(await field.inputValue(), "Ask us. Book a call.");
  await audit.click();
  await field.fill(baseline);
  await page.locator("summary").filter({ hasText: "Voice & evidence" }).click();
  await page
    .getByLabel("Compare with a voice sample")
    .fill("Speak to your adviser. Book a meeting.");
  await page.getByText(/Draft · 2 sentences/).waitFor();
  await click("All pages");
  await page.getByText(/Draft · 6 sentences/).waitFor();
  await page.locator("summary").filter({ hasText: "Voice & evidence" }).click();
  await click("Pin variant");
  const original = await field.inputValue();
  await field.fill("Speak to an adviser about the choices ahead.");
  await capture("variants", "Editorial desk", [1440, 390]);
  await click("Use option 1");
  assert.equal(await field.inputValue(), original);
  await page.getByText("Replace across pages", { exact: true }).click();
  await page.getByLabel("Find wording").fill("always");
  await page.getByLabel("Replace with").fill("can");
  await click("Apply to 1 page");
  assert.doesNotMatch(await field.inputValue(), /always/);
  await click("Undo replacement");
  assert.equal(await field.inputValue(), original);
  await page.getByText("Replace across pages", { exact: true }).click();
  await capture("writing", "Editorial desk");
  await field.fill("Book a call with our team.");
  await click("Phone preview");
  await capture("proof", "Editorial desk", [1440, 320]);
  assert.equal(await page.getByLabel("Editable draft").count(), 0);
  await click("Reset sample");
  assert.match(await field.inputValue(), /always/);
  await page.goto("about:blank");
  await page.goto(url("build"));
  const proof = page.getByRole("region", { name: "Website proof" });
  const frame = proof.frameLocator("iframe");
  await frame.locator("body.Editorial h1").waitFor();
  assert.equal(await frame.locator("h1").innerText(), "Clarity starts here.");
  assert.equal(await proof.locator("iframe").getAttribute("sandbox"), "");
  await capture("website", "Website proof");
  for (const name of ["Organic", "Modern"]) {
    await click(name);
    await frame.locator("body." + name).waitFor();
    await capture("website-" + name, "Website proof", [1440]);
  }
  await proof.getByRole("button", { name: "Contact", exact: true }).click();
  await click("Phone");
  await frame.getByRole("heading", { name: "Contact", exact: true }).waitFor();
  assert.ok(await frame.locator("form button").isDisabled());
  await capture("website-phone", "Website proof", [1440, 320]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
