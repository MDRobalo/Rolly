import { test, expect } from "@playwright/test";
import { openApp, openMenu, demoLogin, firstFreePin } from "./helpers.js";

test.describe("kaart", () => {
  test("toont pins en het aantal beschikbare wagens", async ({ page }) => {
    await openApp(page);
    await expect(page.getByRole("button", { name: /beschikbaar in de buurt/ })).toBeVisible();
    expect(await page.getByTestId("pin").count()).toBeGreaterThan(3);
  });

  test("leeftijdsfilter verandert het aantal beschikbare wagens", async ({ page }) => {
    await openApp(page);
    const chip = page.getByRole("button", { name: /beschikbaar in de buurt/ });
    const before = await chip.innerText();
    await page.getByRole("button", { name: /6–10 jaar/ }).click();
    await expect(chip).not.toHaveText(before);
  });

  test("een pin openen toont adresblok en navigatielink", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    const link = page.getByRole("link", { name: "Navigeer via Google Maps" });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=51\./);
  });

  test("testlocatie toont wagens in de buurt met navigatie", async ({ page }) => {
    await openApp(page);
    await page.getByRole("button", { name: "Ga naar mijn huidige locatie" }).click();
    await page.getByRole("button", { name: /Gebruik testlocatie/ }).click();
    await page.getByRole("button", { name: /beschikbaar in de buurt/ }).click();
    await expect(page.getByText(/wagens? in de buurt/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Navigeer naar wagen/ })).toBeVisible();
  });
});

test.describe("inloggen en registreren", () => {
  test("lege velden op de inlogpagina geven foutmeldingen", async ({ page }) => {
    await openApp(page);
    await openMenu(page);
    await page.locator("button:visible", { hasText: "Inloggen" }).first().click();
    await page.getByRole("button", { name: "Inloggen" }).last().click();
    await expect(page.getByText(/e-mailadres/i).first()).toBeVisible();
    await expect(page.getByText(/wachtwoord/i).first()).toBeVisible();
  });

  test("registratieformulier valideert verplichte velden", async ({ page }) => {
    await openApp(page);
    await openMenu(page);
    await page.locator("button:visible", { hasText: "Account aanmaken" }).first().click();
    await page.getByRole("button", { name: /Doorgaan naar verificatie/ }).click();
    await expect(page.getByText("Vul een geldig e-mailadres in.")).toBeVisible();
    await expect(page.getByText("Vul een geldig Nederlands telefoonnummer in.")).toBeVisible();
    await expect(page.getByText("Gebruik het formaat 1234 AB.")).toBeVisible();
  });

  test("demo-login toont Mijn ritten", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await openMenu(page);
    await expect(page.locator("button:visible", { hasText: "Mijn ritten" }).first()).toBeVisible();
  });
});

test.describe("rit", () => {
  test("volledige rit: ontgrendelen, rijden, beëindigen en bonnetje", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    // Terug naar de kaart na de demo-login
    await openMenu(page);
    await page.locator("button:visible", { hasText: "Kaart" }).first().click();
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Ontgrendel deze wagen/ }).click();
    await page.getByRole("button", { name: /Slot is open, start de rit/ }).click();
    await page.getByRole("button", { name: /Rit beëindigen/ }).click();
    await expect(page.getByText("Bedankt voor je rit!")).toBeVisible({ timeout: 20000 });
  });
});
