import { chooseView, teamTrigger } from "./team-menu.mjs";
/** Run against scripts/preview-team.py on port 3000 with MONOLITH_TEAM_DEMO=1.
 * A local gateway requires an HttpOnly session for HTML, assets AND data.
 * Exercise Chromium's actual credential handling, including a lost session.
 */
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { chromium } from "playwright-core";
import { pages } from "../apps/web/lib/types.ts";

const missing = [],
  paths = new Set(),
  errors = [];
let expired = false;
const gateway = createServer((req, res) => {
  const path = new URL(req.url, "http://127.0.0.1").pathname;
  const session = req.headers.cookie
    ?.split("; ")
    .includes("test_gateway=active");
  if (path === "/") {
    res.setHeader(
      "Set-Cookie",
      "test_gateway=active; HttpOnly; SameSite=Lax; Path=/",
    );
  } else if (!session || (expired && path.startsWith("/api/"))) {
    if (!session) missing.push(path);
    res.writeHead(401, { "content-type": "text/html" });
    res.end("Unauthorised");
    return;
  }
  paths.add(path);
  const headers = { ...req.headers };
  delete headers.cookie;
  const upstream = request(
    {
      hostname: "127.0.0.1",
      port: Number(process.env.MONOLITH_TEST_PORT || 3000),
      path: req.url,
      headers,
      method: req.method,
    },
    (response) => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    },
  );
  upstream.on("error", (err) => {
    errors.push(err.message);
    res.writeHead(502);
    res.end();
  });
  req.pipe(upstream);
});
await new Promise((resolve) => gateway.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + gateway.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: [
    "--disable-gpu",
    "--disable-webgl",
    "--disable-dev-shm-usage",
    "--no-proxy-server",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 765, height: 780 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
  await page.goto(origin + "/#executive-intelligence");
  await page
    .getByRole("button", { name: "Team workspace", exact: true })
    .waitFor();
  await page.getByText("Throughput", { exact: true }).first().waitFor();
  for (const name of pages) {
    const hash = name.toLowerCase().replaceAll(" ", "-");
    await page.goto(origin + "/#" + hash);
    await page
      .locator('.crumb [aria-current="page"]')
      .filter({ hasText: name })
      .waitFor();
    await page.waitForFunction(
      () =>
        document.querySelector(".page-content")?.innerText.trim().length > 40,
    );
    if (name === "Intelligence studio") {
      const archive = page.waitForResponse(origin + "/replays/index.json");
      await page.getByRole("button", { name: "Live run archive" }).click();
      assert.equal((await archive).status(), 200);
      await page.keyboard.press("Escape");
    }
    assert.equal(await page.locator("section.error").count(), 0, name);
    assert.deepEqual(missing, []);
    console.log("Loaded", name);
  }
  await page.reload();
  await page.locator(".page-foot").waitFor();
  await page.goto(origin + "/?agency=team#agency-operations");
  await teamTrigger(page).waitFor();
  await chooseView(page, "Intake");
  await page.reload();
  await teamTrigger(page).waitFor();
  await chooseView(page, "Intake");
  for (const path of [
    "/api/workspace",
    "/api/records",
    "/api/report",
    "/api/team",
    "/replays/index.json",
  ])
    assert.ok(paths.has(path), path);
  expired = true;
  await page.reload();
  await page.getByText(/host could not verify your session/).waitFor();
  assert.equal(await page.getByText("Use browser workspace").count(), 0);
  assert.equal(await page.getByLabel("Workspace access token").count(), 0);
  expired = false;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await teamTrigger(page).waitFor();
  await chooseView(page, "Intake");
  assert.deepEqual(missing, []);
  assert.deepEqual(errors, []);
  console.log(
    "Gateway session, workspace reload, team reload and expiry recovery passed.",
  );
} finally {
  await browser.close();
  gateway.close();
  gateway.closeAllConnections();
}
