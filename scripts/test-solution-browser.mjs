/** Only run against a fresh disposable loopback MONOLITH_TEAM_DEMO=1 at 9017. */
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
const out = process.env.MONOLITH_QA_OUTPUT;
if (out) await mkdir(out, { recursive: true });
const origin = "http://127.0.0.1:9017";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(45000);
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(origin + "/#overview");
  const actor = await page.evaluate(
    async () =>
      (await (await fetch("/api/workspace?include_data=false")).json())
        .identity,
  );
  assert.equal(actor.role, "demo");
  const click = async (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  const nav = async (name) =>
    page
      .getByRole("navigation", { name: "Process investigation" })
      .getByRole("button", { name, exact: true })
      .click();
  await click("Discover");
  await click("Operations intelligence");
  await page.getByText("Where time accumulates").waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1440, 1280, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width < 600 ? 850 : 960 });
    for (const stage of [
      "Pulse",
      "Opportunities",
      "Evidence",
      "Economics",
      "Solution",
      "Decisions",
    ]) {
      await nav(stage);
      if (stage === "Evidence")
        await page
          .getByRole("group", {
            name: "Filter occurrences by elapsed interval",
          })
          .waitFor();
      if (stage === "Decisions")
        await page.getByText("Prepare for review", { exact: true }).waitFor();
      await page.waitForTimeout(100);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (out && [1440, 390, 320].includes(width))
        await page.screenshot({
          path: out + "/" + width + "-" + stage + ".png",
        });
      assert(overflow <= 1, stage + " " + width + " overflow " + overflow);
    }
    console.log("Passed", width);
  }
  await page.setViewportSize({ width: 1280, height: 920 });
  await nav("Pulse");
  await click("Frequency");
  await click(/^Trace from CRM/);
  await page.getByRole("heading", { name: "Picking assigned" }).waitFor();
  await click("Elapsed time");
  await nav("Opportunities");
  await click(/^Rank 01,/);
  await click(/^Typical delay/);
  await click("Next eight");
  await click("Previous eight");
  await click("Effort matrix");
  await click("Ranked view");
  await page.getByLabel("Find a transition").fill("Refund");
  await click("Clear filters");
  await click("Compare links");
  await page.getByText(/cases overlap/).waitFor();
  await click("Investigate");
  await page.getByRole("heading", { name: "Case explorer" }).waitFor();
  await page.getByLabel("Case ID").fill("non-existent-case");
  await click("Search cases");
  await page.getByText("No case matches this ID.").waitFor();
  await click("Clear case search");
  await click("Engineering");
  await click("Finance");
  await nav("Pulse");
  for (const sample of ["production", "finance", "logistics", "services"]) {
    await page.getByLabel("Evidence set").selectOption(sample);
    await page.getByText("Where time accumulates").waitFor();
    await nav("Decisions");
    await page.getByText(/Practice only/).waitFor();
  }
  await page.getByLabel("Evidence set").selectOption("workspace");
  await click("Trace evidence");
  await click(/^Filter 12–24h/);
  await click("Inspect 26 intervals");
  await page.getByText("1–12 of 26").waitFor();
  await click("Pin interval");
  await click("Next cases");
  await page.getByText("13–24 of 26").waitFor();
  await click("Next cases");
  await page.getByText("25–26 of 26").waitFor();
  await page.getByText(/Pinned · NS-/).waitFor();
  const cases = page.getByRole("button", { name: /^NS-.*h$/ });
  assert.equal(await cases.count(), 2);
  for (const name of await cases.allTextContents()) {
    const h = Number(name.match(/([0-9]{2}(?:[.][0-9]+)?)h$/)?.[1]);
    assert(h >= 12 && h <= 24, name);
  }
  await click("Clear interval · 12–24h");
  await page.getByText("1–12 of 132").waitFor();
  await click("Next cases");
  await click("Previous cases");
  await click("Model the economics");
  await click("1Y");
  await page.getByLabel("Inspect cash by month").press("ArrowRight");
  await page.getByText("Month 13 / 60").waitFor();
  await click("Test threshold");
  assert.equal(
    await page.getByRole("slider", { name: /Adoption/ }).inputValue(),
    "34",
  );
  await click("Reset");
  await click("5Y");
  await page.getByLabel(/Active min removed/).fill("14");
  await click("Model Integration");
  await page.getByLabel(/Active min removed/).fill("23");
  await click("Model Rules");
  assert.equal(await page.getByLabel(/Active min removed/).inputValue(), "14");
  await click("Compare solutions");
  await click("Exception");
  await click(/03 · Human review/);
  await page.getByText("Review withheld").waitFor();
  await click("Next step");
  await page.getByText("Records disagree").waitFor();
  await click("Normal flow");
  await click(/Custom software/);
  await click("Prepare review");
  await click(/^Approval Pending/);
  await page.getByText(/Approval unlocks the implementation brief/).waitFor();
  await click("Name an owner");
  const owner = page.getByLabel("Accountable owner");
  assert(await owner.evaluate((el) => el === document.activeElement));
  await owner.fill("Test owner");
  const note = page.getByLabel(/Reason or evidence/);
  await note.fill("Fictional test proposal");
  await page.getByText("Ready to propose").waitFor();
  await click("Propose version 1");
  await page.getByText("Version 1 · proposed").waitFor();
  assert.equal(await page.getByText("Export approved blueprint").count(), 0);
  await note.fill("Test reviewer checked source pairs");
  await click("Approve blueprint v1");
  const download = page.waitForEvent("download");
  await click("Export approved blueprint");
  const blueprint = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  assert.equal(blueprint.proposal.inputs.minutes, 14);
  assert.match(blueprint.proposal.basis.gate, /30 matched cases/);
  assert.equal(blueprint.proposal.downside.hours, blueprint.proposal.forecast.hours / 2);
  assert.equal(blueprint.proposal.plan.title, "Custom software");
  assert.equal(blueprint.history[0].kind, "approved");
  assert.equal(
    blueprint.proposal.comparisons.find((x) => x.title === "Integration").inputs
      .minutes,
    23,
  );
  const readable = page.waitForEvent("download");
  await click("Download readable brief");
  const text = await readFile(await (await readable).path(), "utf8");
  assert.match(text, /IMPLEMENTATION BRIEF/);
  assert.match(text, /Custom software/);
  await note.fill("Shadow pilot only");
  await click("Record pilot start");
  await page.getByLabel("Period start").fill("2025-01-01");
  await page.getByLabel("Period end").fill("2025-01-31");
  await page.getByLabel("Occurrences", { exact: true }).fill("100");
  await page.getByLabel("Minutes before").fill("10");
  await page.getByLabel("Minutes after").fill("4");
  await note.fill("Sample of 100 fictional cases");
  await click("Record outcome");
  await page.getByText(/Reported 10h released/).waitFor();
  await page.reload();
  await page.getByText("Version 1 · measured").waitFor();
  await nav("Pulse");
  await page.getByLabel("Discovery window").selectOption("7");
  await page.getByText("Decision register", { exact: true }).waitFor();
  await click(/v1 · measured/);
  assert.equal(await page.getByLabel("Discovery window").inputValue(), "30");
  await click("Use saved assumptions & design");
  assert.equal(await page.getByLabel(/Active min removed/).inputValue(), "14");
  assert.deepEqual(errors, []);
  console.log("Practice isolation, review, export and pilot history passed.");
} finally {
  await browser.close();
}
