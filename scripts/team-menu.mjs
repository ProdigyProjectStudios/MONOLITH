import assert from "node:assert/strict";

export const teamTrigger = (page) =>
  page.getByRole("button", { name: /^Team views · / });
export const teamViews = (page) =>
  page.getByRole("group", { name: "Team views" });
export async function chooseView(page, name) {
  await teamTrigger(page).click();
  await teamViews(page).getByRole("button", { name, exact: true }).click();
  await teamViews(page).waitFor({ state: "hidden" });
}

export async function checkTeamMenu(page) {
  const trigger = teamTrigger(page);
  await trigger.press("ArrowDown");
  await teamViews(page).waitFor();
  await page.waitForFunction(() =>
    document.activeElement?.closest('[aria-label="Team views"]'),
  );
  await page.keyboard.press("End");
  await page.waitForFunction(() =>
    document.activeElement?.matches(
      '[aria-label="Team views"] button:last-child',
    ),
  );
  await page.keyboard.press("Escape");
  await teamViews(page).waitFor({ state: "hidden" });
  assert.ok(
    await trigger.evaluate((button) => button === document.activeElement),
  );
}
