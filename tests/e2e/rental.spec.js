import { test, expect } from "@playwright/test";

async function openRental(page, viewport = { width: 1280, height: 800 }) {
  await page.setViewportSize(viewport);
  await page.goto("/#rental");
  await expect(page.getByRole("heading", { name: /Huur een kinderwagen/ })).toBeVisible();
}

test.describe("reserveringsapp: aparte pagina Reserveren", () => {
  test("menu-item Reserveren staat direct naast Aanbod", async ({ page }) => {
    await openRental(page);
    const nav = page.locator("nav").first();
    const labels = (await nav.locator("button, a").allInnerTexts()).map((t) => t.trim());
    const i = labels.indexOf("Aanbod");
    expect(i).toBeGreaterThanOrEqual(0);
    expect(labels[i + 1]).toBe("Reserveren");
  });

  test("opent een aparte pagina met alle wagens", async ({ page }) => {
    await openRental(page);
    await page.getByTestId("nav-reserve").click();
    await expect(page.getByTestId("reserve-page")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Reserveer een kinderwagen" })).toBeVisible();
    await expect(page.locator('[data-testid^="reserve-option-"]')).toHaveCount(5);
    await expect(page.getByRole("heading", { name: /Huur een kinderwagen/ })).toHaveCount(0); // niet de homepagina
  });

  test("een wagen kiezen start het reserveren en Terug gaat naar de pagina Reserveren", async ({ page }) => {
    await openRental(page);
    await page.getByTestId("nav-reserve").click();
    await page.getByRole("button", { name: /Kies Puck/ }).click();
    await expect(page.getByText("Voor welke periode?")).toBeVisible();
    await page.getByRole("button", { name: /Terug naar wagen kiezen/ }).click();
    await expect(page.getByTestId("reserve-page")).toBeVisible();
  });

  test("reserveren vanuit het aanbod laat Terug naar het aanbod gaan", async ({ page }) => {
    await openRental(page);
    await page.getByRole("button", { name: /^Reserveer/ }).first().click();
    await page.getByRole("button", { name: /Terug naar aanbod/ }).click();
    await expect(page.getByRole("heading", { name: /Huur een kinderwagen/ })).toBeVisible();
  });

  test("de leeftijd van het kind markeert passende wagens en neemt de leeftijd mee", async ({ page }) => {
    await openRental(page);
    await page.getByTestId("nav-reserve").click();
    await page.getByLabel("Leeftijd van je kind").fill("8");
    const fits = page.locator('[data-testid^="reserve-option-"][data-fits="true"]');
    const noFit = page.locator('[data-testid^="reserve-option-"][data-fits="false"]');
    expect(await fits.count()).toBeGreaterThan(0);
    expect(await noFit.count()).toBeGreaterThan(0);
    await expect(page.getByTestId("reserve-option-puck")).toHaveAttribute("data-fits", "false");
    await expect(page.getByRole("button", { name: /Kies Puck/ })).toBeDisabled();

    const fitId = (await fits.first().getAttribute("data-testid")).replace("reserve-option-", "");
    await fits.first().getByRole("button", { name: /^Kies / }).click();
    await page.getByLabel("Ophaaldatum").fill("2030-06-01");
    await page.getByLabel("Terugbrengdatum").fill("2030-06-03");
    await page.getByRole("button", { name: /Volgende/ }).click();
    await expect(page.getByLabel(/leeftijd/i).first()).toHaveValue("8");
    expect(fitId).toBeTruthy();
  });

  test("werkt via het mobiele menu", async ({ page }) => {
    await openRental(page, { width: 390, height: 800 });
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByTestId("nav-reserve-mobile").click();
    await expect(page.getByTestId("reserve-page")).toBeVisible();
  });
});
