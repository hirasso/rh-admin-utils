import { test, expect } from "@playwright/test";

/** Smoke tests for shipped dependencies, so Renovate can auto-merge their majors */
test.describe("Shipped dependencies", () => {
  test("ACF code field renders, edits and saves (codemirror)", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));

    await page.goto("/wp-admin/post-new.php?post_type=rhau_fields");
    const field = page.locator(".acf-field[data-name='code']");
    const editor = field.locator(".cm-content");

    await expect(field.locator("textarea")).toBeHidden();
    await editor.click();
    await page.keyboard.type("true");

    await page.locator("#publish").click();
    await expect(page.locator("#message")).toBeVisible();

    await expect(editor).toHaveText("true");
    await expect(field.locator("textarea")).toHaveValue("true");
    expect(errors).toEqual([]);
  });

  test("ACF text field applies its mask (@alpinejs/mask)", async ({ page }) => {
    await page.goto("/wp-admin/post-new.php?post_type=rhau_fields");
    const input = page.locator(".acf-field[data-name='masked'] input");

    await input.pressSequentially("12345678");
    await expect(input).toHaveValue("12/34/5678");
  });

  test("UpdateChecker finds an update (plugin-update-checker)", async ({ page }) => {
    await page.goto("/wp-admin/plugins.php");
    const row = page.locator("tr[data-slug='rh-admin-utils']");

    await row.getByRole("link", { name: "Check for updates" }).click();
    await expect(page.getByText(/A new version of .+ is available/)).toBeVisible();

    await expect(
      page.locator("tr.plugin-update-tr[data-slug='rh-admin-utils']"),
    ).toContainText("999.0.0");
  });
});
