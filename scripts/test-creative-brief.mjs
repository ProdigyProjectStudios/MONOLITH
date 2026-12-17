/** Test directed drafts, visual exploration and passage refinement against synthetic responses. All team writes intercepted. */
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:" + Number(process.env.MONOLITH_TEST_PORT || 3000);
const team = await (await fetch(origin + "/api/team")).json();
assert.equal(team.identity.role, "demo");
const p = team.projects.find(
  (x) => x.nodes.brand.ready && x.nodes.brand.state === "pending",
);
assert.ok(p, "A seeded demo with pending Brand system work is required");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-gpu", "--disable-webgl", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 900 },
  });
  const attempted = [],
    errors = [];
  let mock = false;
  const prepared = team.projects.find((x) => x.nodes.brand.state === "review");
  const passage = "always find a solution";
  const original = "We always find a solution. Book a consultation.";
  const options = [
    "listen first",
    "clarify your options",
    "start with a question",
  ];
  const values = {
    brand: ["Editorial", "Modern", "Organic"].map((style, i) => ({
      style,
      typography: ["Serif", "Sans", "Italic"][i],
      photo: ["tide", "form", "ridge"][i],
      ink: "#162e1b",
      paper: "#efeaeb",
      accent: "#bfbcda",
      headline: "Concept " + (i + 1),
      voice: "Inviting and clear",
      positioning: "Meet the advisers",
    })),
    copy: options.map((v) => original.replace(passage, v)),
  };
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/team" && req.method() === "GET") {
      return route.fulfill({
        json: mock
          ? { ...team, ai: true, identity: { ...team.identity, role: "admin" } }
          : team,
      });
    }
    if (url.pathname.startsWith("/api/team") && req.method() !== "GET") {
      const payload = req.postDataJSON();
      attempted.push([url.pathname, payload]);
      if (
        url.pathname ===
        "/api/team/projects/" + prepared.id + "/alternatives"
      ) {
        const node = prepared.nodes[payload.step];
        node.alternatives = values[payload.step].map((value, i) => ({
          value,
          page: payload.page,
          origin: payload.explore,
          actor: "mock",
          id: "alt-" + i,
          at: node.versions[0].at,
          version: 1,
        }));
        prepared.revision++;
        return route.fulfill({ json: {} });
      }
      return route.fulfill({ json: { steps: ["brand"] } });
    }
    return route.continue();
  });
  await page.goto(
    origin +
      "/?agency=team&view=Execution&project=" +
      p.id +
      "&step=brand#agency-operations",
  );
  const trigger = page.getByText("Direct one model draft", { exact: true });
  await page
    .getByRole("button", { name: "Prepare Brand system", exact: true })
    .waitFor();
  assert.equal(await trigger.count(), 0);
  mock = true;
  await page.reload();
  await trigger.click();
  await page.getByLabel("Creative freedom").selectOption("Exploratory");
  await page.getByLabel("Include at least once").fill("Independent advice");
  await page.getByLabel("Avoid throughout").fill("advice");
  const generate = page.getByRole("button", {
    name: "Generate Brand system only",
  });
  assert.ok(await generate.isDisabled());
  await page.getByLabel("Avoid throughout").fill("guarantee");
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    ),
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await generate.click();
  assert.deepEqual(attempted, []);
  page.once("dialog", (dialog) => dialog.accept());
  await generate.click();
  await page
    .getByText(/Run finished/)
    .first()
    .waitFor();
  assert.equal(attempted.length, 1);
  const [route, body] = attempted[0];
  assert.equal(route, "/api/team/projects/" + p.id + "/run");
  assert.equal(body.step, "brand");
  assert.equal(body.provider, "agent");
  assert.equal(body.creative_brief.latitude, "Exploratory");
  assert.equal(body.creative_brief.include, "Independent advice");
  assert.equal(body.creative_brief.exclude, "guarantee");
  const open = (step) =>
    page.goto(
      origin +
        "/?agency=team&view=Execution&project=" +
        prepared.id +
        "&step=" +
        step +
        "#agency-operations",
    );
  const btn = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const explore = page.getByText("Explore with AI", { exact: true });
  const generateOptions = btn("Generate three options");
  const confirm = () =>
    page.once("dialog", async (d) => {
      assert.match(d.message(), /One request for three options/);
      await d.accept();
    });
  mock = false;
  await open("brand");
  await btn("Save concept").waitFor();
  assert.equal(await explore.count(), 0);
  mock = true;
  await page.reload();
  await explore.click();
  const version = prepared.revision;
  page.once("dialog", (d) => d.dismiss());
  await generateOptions.click();
  assert.equal(attempted.length, 1);
  confirm();
  await generateOptions.click();
  await page
    .getByText(/Project library updated/)
    .first()
    .waitFor();
  await btn("Project library · 3").waitFor();
  assert.equal(attempted.length, 2);
  assert.deepEqual(attempted[1][1], {
    step: "brand",
    page: 0,
    selection: "",
    explore: "Distinctive",
    revision: version,
  });
  await btn("Compare directions").click();
  await page.getByLabel("Source for direction 1").selectOption("alt-2");
  await btn("Preview saved direction 1").click();
  assert.equal(
    await page.getByLabel("Try a headline").inputValue(),
    "Concept 3",
  );
  assert.equal(
    await page.getByLabel("Editable draft").inputValue(),
    prepared.nodes.brand.versions[0].text,
  );
  prepared.nodes.copy = {
    ...prepared.nodes.copy,
    state: "review",
    versions: [
      {
        ...prepared.nodes.brand.versions[0],
        text: prepared.pages
          .map((name, i) => (i === 1 ? original : "Copy for " + name))
          .join("\n"),
      },
    ],
  };
  await open("copy");
  await btn("About").click();
  const field = page.getByLabel("Edit page 2");
  await field.press("Control+Home");
  for (let n = 0; n < original.indexOf(passage); n++)
    await field.press("ArrowRight");
  for (let n = 0; n < passage.length; n++)
    await field.press("Shift+ArrowRight");
  assert.equal(await page.getByLabel("Refine selection").inputValue(), passage);
  await explore.click();
  await page.getByText("Only this passage will change.").waitFor();
  await page.getByLabel("Exploration goal").selectOption("More persuasive");
  confirm();
  await generateOptions.click();
  await page
    .getByText(/Project library updated/)
    .first()
    .waitFor();
  await btn("Project library · 3").waitFor();
  assert.equal(attempted.length, 3);
  assert.deepEqual(attempted[2], [
    "/api/team/projects/" + prepared.id + "/alternatives",
    {
      revision: version + 1,
      step: "copy",
      page: 1,
      explore: "More persuasive",
      selection: passage,
    },
  ]);
  assert.equal(await field.inputValue(), original);
  await btn("Use this wording").first().click();
  assert.equal(await field.inputValue(), values.copy[2]);
  assert.ok(await generateOptions.isDisabled());
  assert.equal(attempted.length, 3);
  assert.deepEqual(errors, []);
  console.log(
    "Three-option brand and selected-passage requests intercepted. No external actions or saved draft edits.",
  );
  console.log(
    "Demo hidden, mock admin mobile controls, conflict, cancel and single stage submission passed.",
  );
} finally {
  await browser.close();
}
