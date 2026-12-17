/** Exercise the exported application and worker without a server or model. */
import assert from "node:assert/strict";
import path from "node:path";
import { chromium } from "playwright-core";
import { serveExport } from "./serve-test-export.mjs";
const web = await serveExport(path.resolve("dist"));
const origin = "http://127.0.0.1:" + web.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.setDefaultTimeout(60000);
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin === origin && !u.pathname.startsWith("/api/"))
      return route.continue();
    errors.push(u.pathname);
    return route.abort();
  });
  await page.goto(origin + "/#operations-intelligence");
  await page.getByText("Where time accumulates").waitFor();
  await page.getByLabel("Evidence set").selectOption("logistics");
  await page.getByText("72 cases", { exact: false }).first().waitFor();
  await page.getByRole("button", { name: "Trace evidence" }).click();
  await page
    .getByText(/logistics.csv/)
    .first()
    .waitFor();
  await page.getByRole("button", { name: "Decisions", exact: true }).click();
  await page.getByText(/Practice only/).waitFor();
  await page.goBack();
  await page
    .getByText(/logistics.csv/)
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Offline workspace, independent practice records, evidence and browser history passed.",
  );
} finally {
  await browser.close();
  web.close();
}
