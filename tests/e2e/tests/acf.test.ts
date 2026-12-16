import { test, expect } from "@playwright/test";

test.describe("ACF flexible content", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/wp-admin/post-new.php?post_type=rhau_fields");
  });

  test("Adds the only layout without showing the popup", async ({ page }) => {
    const field = page.locator(".acf-field[data-name='single_layout']");
    const rows = field.locator(".values > .layout");

    await field.locator("[data-context='bottom-actions']").click();
    await expect(rows).toHaveCount(1);
    await expect(page.locator(".acf-fc-popup")).toHaveCount(0);

    /** Inserts before the layout whose add button was clicked */
    await rows.first().locator("input[type='text']").fill("first");
    await rows.first().hover();
    await rows.first().locator(".acf-fc-layout-controls [data-name='add-layout']").click();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1).locator("input[type='text']")).toHaveValue("first");
  });

  test("Shows the popup for multiple layouts", async ({ page }) => {
    const field = page.locator(".acf-field[data-name='two_layouts']");

    await field.locator("[data-context='bottom-actions']").click();
    await expect(page.locator(".acf-fc-popup")).toBeVisible();
    await expect(field.locator(".values > .layout")).toHaveCount(0);
  });
});
