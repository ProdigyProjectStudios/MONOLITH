import test from "node:test";
import assert from "node:assert/strict";
import {
  contrast,
  adjustInk,
  readColours,
  previewEdits,
} from "../apps/web/lib/studioTools.ts";
test("Studio colours round trip the approved creative format", () => {
  const palette = { ink: "#445566", paper: "#343536", accent: "#3344AA" };
  assert.deepEqual(
    readColours(
      "Modern direction · #445566 primary · #343536 background · #3344AA accent · Headline · Fine",
    ),
    palette,
  );
  assert.equal(contrast("#000000", "#FFFFFF"), 21);
  for (const paper of ["#111111", "#FFFFFF", "#777777", "#418A51"]) {
    const ink = adjustInk({ ...palette, paper, ink: paper });
    assert.ok(contrast(ink, paper) >= 4.5);
  }
});
test("Replacements remain literal, preserve line boundaries and protect metadata separators", () => {
  assert.deepEqual(previewEdits("A. B. A.\nC.\nA.", "A.", "$&", false), [
    { index: 0, before: "A. B. A.", after: "$& B. $&" },
    { index: 2, before: "A.", after: "$&" },
  ]);
  assert.deepEqual(previewEdits("Title | Contact", "|", "→", true), []);
  assert.deepEqual(
    previewEdits("Title | Contact", "Contact", "Hello|world", true),
    [],
  );
  assert.deepEqual(previewEdits("Page", "Page", "Page\nTwo", false), []);
});

import { reviewPages, sentences } from "../apps/web/lib/editorialReview.ts";

test("Editorial review checks duplicate openings, claims and calls to action per page", () => {
  const rows = reviewPages(
    [
      "We make it simple to choose. Book a call.",
      "We make it simple to get guaranteed results.",
      "",
    ],
    ["Home", "About", "Contact"],
    false,
  );
  assert.ok(rows[0].issues.includes("Repeated opening"));
  assert.ok(!rows[0].issues.includes("No clear next step"));
  assert.ok(rows[1].issues.includes("Verify a claim"));
  assert.ok(rows[1].issues.includes("No clear next step"));
  assert.deepEqual(rows[2].issues, ["Add copy"]);
  assert.deepEqual(sentences("Make it clear. Why? Act!"), [
    "Make it clear.",
    "Why?",
    "Act!",
  ]);
});
test("SEO analysis uses the description and keeps a missing title visible", () => {
  const [home, contact] = reviewPages(
    ["Guaranteed success | Get in touch.", "| Call us."],
    ["Home", "Contact"],
    true,
  );
  assert.deepEqual(home.issues, []);
  assert.ok(contact.issues.includes("Check metadata"));
});
