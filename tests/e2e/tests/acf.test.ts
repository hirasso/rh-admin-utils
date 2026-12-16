import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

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

test.describe("ACF flexible content clipboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/wp-admin/post-new.php?post_type=rhau_fields");
  });

  const getSection = (page: Page, name: string) =>
    page.locator(`.acf-field-flexible-content[data-name='${name}_sections']`);

  const fc = ":scope > .acf-input > .acf-flexible-content";
  const getAddButton = (field: Locator) =>
    field.locator(`${fc} > .acf-actions [data-context='bottom-actions']`);
  const getLayouts = (field: Locator) => field.locator(`${fc} > .values > .layout`);

  const addLayout = async (page: Page, field: Locator, label: string) => {
    await getAddButton(field).click();
    await page.locator(".acf-fc-popup a", { hasText: label }).click();
  };

  const copyLayout = async (page: Page, layout: Locator) => {
    await layout.locator("[data-name='more-layout-actions']").first().click();
    await page.locator(".acf-more-layout-actions [data-action='rhau-copy-layout']").click();
  };

  test("Copies a layout into another clone of the same field", async ({ page }) => {
    const sectionA = getSection(page, "section_a");
    const sectionB = getSection(page, "section_b");

    await addLayout(page, sectionA, "Test Block");
    const source = getLayouts(sectionA).first();

    await source.locator(".acf-field[data-name='content'] textarea.wp-editor-area").evaluate((el) => {
      (window as any).tinymce.get(el.id).setContent("<p>Hello clipboard</p>");
    });

    const links = source.locator(".acf-field[data-name='links']");
    await links.locator("[data-event='add-row']").last().click();
    await links.locator("[data-event='add-row']").last().click();
    await links.locator(".acf-row:not(.acf-clone) input[type='text']").nth(0).fill("one");
    await links.locator(".acf-row:not(.acf-clone) input[type='text']").nth(1).fill("two");

    const notes = source.locator(".acf-field[data-name='notes']");
    await getAddButton(notes).click();
    await getLayouts(notes).locator("input[type='text']").fill("nested");

    await copyLayout(page, source);

    /** Incompatible field: no clipboard entry */
    await page.locator(".acf-field[data-name='two_layouts'] [data-context='bottom-actions']").click();
    await expect(page.locator(".acf-fc-popup [data-layout='rhau-clipboard']")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await page.locator("#title").click();

    await addLayout(page, sectionB, "From Clipboard: Test Block");
    const pasted = getLayouts(sectionB);
    await expect(pasted).toHaveCount(1);

    const assertValues = async () => {
      await expect(
        pasted.locator(".acf-field[data-name='content'] textarea.wp-editor-area"),
      ).toHaveValue(/Hello clipboard/);
      const linkInputs = pasted.locator(
        ".acf-field[data-name='links'] .acf-row:not(.acf-clone) input[type='text']",
      );
      await expect(linkInputs).toHaveCount(2);
      await expect(linkInputs.nth(0)).toHaveValue("one");
      await expect(linkInputs.nth(1)).toHaveValue("two");
      await expect(
        getLayouts(pasted.locator(".acf-field[data-name='notes']")).locator("input[type='text']"),
      ).toHaveValue("nested");
    };
    await assertValues();

    /** Names fit the target field: values survive a save */
    await page.locator("#publish").click();
    await page.waitForURL(/post\.php\?post=\d+&action=edit/);
    await expect(getLayouts(sectionA)).toHaveCount(1);
    await expect(pasted).toHaveCount(1);
    await assertValues();
  });

  test("Shows the popup of single-layout fields with a compatible clipboard", async ({ page }) => {
    const field = page.locator(".acf-field[data-name='single_layout']");
    const rows = field.locator(".values > .layout");

    await field.locator("[data-context='bottom-actions']").click();
    await rows.first().locator("input[type='text']").fill("copied");
    await copyLayout(page, rows.first());

    await field.locator("[data-context='bottom-actions']").click();
    await page.locator(".acf-fc-popup [data-layout='rhau-clipboard']").click();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1).locator("input[type='text']")).toHaveValue("copied");
  });
});
