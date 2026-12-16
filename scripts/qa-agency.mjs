// Only the server's escaped, generated documents are accepted. No live crawling.
import { chromium } from "playwright-core";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const files = JSON.parse(readFileSync(0, "utf8"));
const axe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const root = "https://preview.invalid/";
const checks = [],
  failures = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage", "--disable-background-networking"],
});
try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  page.setDefaultTimeout(5000);
  await page.route("**/*", (route) => {
    const url = route.request().url();
    const name = url.slice(root.length);
    if (
      url.startsWith(root) &&
      Object.hasOwn(files, name) &&
      route.request().isNavigationRequest()
    )
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: files[name],
      });
    failures.push("Remove unexpected request or package the asset locally.");
    return route.abort();
  });
  const titles = new Set();
  for (const name of Object.keys(files)) {
    await page.goto(root + name);
    const title = await page.title();
    if (!title.trim() || titles.has(title))
      failures.push(name + " · Supply a unique SEO title.");
    titles.add(title);
    const elapsed = await page.evaluate(
      () => performance.getEntriesByType("navigation")[0].loadEventEnd,
    );
    if (elapsed > 2500 || Buffer.byteLength(files[name]) > 200000)
      failures.push(
        name +
          " · Reduce page size or investigate local load over 2.5 seconds.",
      );
    const issues = await page.evaluate((names) => {
      const errors = [];
      if (
        !document.querySelector("meta[name=description]")?.content ||
        document.querySelectorAll("h1").length !== 1
      )
        errors.push("Supply a description and a single main heading.");
      for (const a of document.links) {
        const url = new URL(a.href);
        if (
          url.origin !== location.origin ||
          !names.includes(url.pathname.slice(1)) ||
          (url.hash && !document.getElementById(url.hash.slice(1)))
        )
          errors.push("Repair link " + a.getAttribute("href"));
      }
      for (const form of document.forms) {
        if (!form.inert || !form.querySelector("button:disabled"))
          errors.push("Disable preview submissions.");
        const email = form.querySelector("input[type=email]");
        if (!email?.labels?.length || !email.required)
          errors.push("Label the email field and make it required.");
        else {
          email.value = "invalid";
          if (email.validity.valid) errors.push("Reject invalid email.");
          email.value = "test@example.invalid";
          if (!email.validity.valid) errors.push("Allow valid email.");
          email.value = "";
        }
      }
      return errors;
    }, Object.keys(files));
    failures.push(...issues.map((error) => name + " · " + error));
    await page.addScriptTag({ content: axe });
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        failures.push(name + " · Fix horizontal overflow at " + width + "px.");
      if (width === 1440) {
        const violations = await page.evaluate(async () =>
          (
            await window.axe.run({
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
              },
            })
          ).violations.map(
            (v) =>
              v.help + " · " + v.nodes[0].target.join(" ") + " · " + v.helpUrl,
          ),
        );
        failures.push(...violations.map((v) => name + " · " + v));
      }
    }
    checks.push(
      name +
        " · " +
        Buffer.byteLength(files[name]) +
        " B · local load " +
        Math.round(elapsed) +
        " ms",
    );
  }
  checks.unshift(
    "Ran axe WCAG A/AA, widths 320/768/1440, local links, headings, metadata, form constraints and page budgets. Verify live routing and real network performance manually.",
  );
  process.stdout.write(
    JSON.stringify({ pages: checks.length - 1, checks, failures }),
  );
} finally {
  await browser.close();
}
