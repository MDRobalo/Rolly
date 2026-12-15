import { test, expect } from "@playwright/test";
import { openApp, openMenu, demoLogin, firstFreePin, loginAndGoToMap, TINY_PNG } from "./helpers.js";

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
    await page.getByTestId("age-filter-button").click();
    await page.getByRole("button", { name: /6–10 jaar/ }).click();
    await expect(chip).not.toHaveText(before);
    await expect(page.getByTestId("age-filter-active")).toBeVisible();
  });

  test("filterknop staat links naast het zoekveld en klapt open en dicht", async ({ page }) => {
    await openApp(page);
    const filter = await page.getByTestId("age-filter-button").boundingBox();
    const search = await page.getByLabel("Zoek een adres of plaats").boundingBox();
    expect(filter.x + filter.width).toBeLessThanOrEqual(search.x); // links van het zoekveld
    expect(Math.abs(filter.y + filter.height / 2 - (search.y + search.height / 2))).toBeLessThan(8); // op dezelfde regel
    await expect(page.getByRole("button", { name: /Alle leeftijden/ })).toHaveCount(0);
    await page.getByTestId("age-filter-button").click();
    await expect(page.getByRole("button", { name: /Alle leeftijden/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /Alle leeftijden/ })).toHaveCount(0);
  });

  test("het filter blijft bruikbaar op een smal scherm", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openApp(page);
    await page.getByTestId("age-filter-button").click();
    const group = page.getByRole("group", { name: "Leeftijd van het kind" });
    for (const name of [/Alle leeftijden/, /0–4 jaar/, /4–6 jaar/, /6–10 jaar/]) {
      await expect(group.getByRole("button", { name })).toBeInViewport();
    }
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
    // na inloggen sta je direct op de kaart
    await expect(page.getByTestId("pin").first()).toBeVisible();
    await openMenu(page);
    await expect(page.locator("button:visible", { hasText: "Mijn ritten" }).first()).toBeVisible();
  });
});

test.describe("rit", () => {
  test("volledige rit met verplichte foto: ontgrendelen, rijden, beëindigen en bonnetje", async ({ page }) => {
    await openApp(page);
    await loginAndGoToMap(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Ontgrendel deze wagen/ }).click();
    await page.getByRole("button", { name: /Slot is open, start de rit/ }).click();
    await page.getByRole("button", { name: /Rit beëindigen/ }).click();

    const dialog = page.getByRole("dialog");
    const finish = dialog.getByRole("button", { name: /Rit beëindigen/ });
    await expect(finish).toBeDisabled(); // zonder foto kan de rit niet worden beëindigd
    await dialog.getByLabel("Foto van de wagen").setInputFiles(TINY_PNG);
    await expect(finish).toBeEnabled();
    await finish.click();

    await expect(page.getByText("Bedankt voor je rit!")).toBeVisible({ timeout: 20000 });
    await expect(page.getByAltText("Foto van de geparkeerde wagen")).toBeVisible();
  });

  test("de foto-dialoog kan worden geannuleerd: de rit loopt door", async ({ page }) => {
    await openApp(page);
    await loginAndGoToMap(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Ontgrendel deze wagen/ }).click();
    await page.getByRole("button", { name: /Slot is open, start de rit/ }).click();
    await page.getByRole("button", { name: /Rit beëindigen/ }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sluiten" }).click();
    await expect(page.getByText(/Onderweg/)).toBeVisible();
  });
});

test.describe("wagenvenster sluiten", () => {
  for (const size of [{ width: 390, height: 800 }, { width: 360, height: 560 }]) {
    test(`X rechtsboven sluit het venster (${size.width}x${size.height})`, async ({ page }) => {
      await page.setViewportSize(size);
      await openApp(page);
      await (await firstFreePin(page)).click();
      const x = page.getByTestId("sheet-close");
      await expect(x).toBeVisible();
      const box = await x.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      await x.click();
      await expect(page.getByTestId("sheet-close")).toHaveCount(0);
    });
  }

  test("Escape sluit het wagenvenster", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("sheet-close")).toHaveCount(0);
  });

  test("lange inhoud scrolt binnen het venster, de X blijft staan", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 480 });
    await openApp(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Hulp nodig of iets melden/ }).scrollIntoViewIfNeeded();
    await expect(page.getByTestId("sheet-close")).toBeInViewport();
  });
});

test.describe("tarief en reserveren", () => {
  test("toont voorbeeldkosten voor een rit", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    await expect(page.getByTestId("cost-examples")).toContainText(/10 min ≈ €\d+\.\d{2}/);
    await expect(page.getByTestId("cost-examples")).toContainText(/60 min/);
  });

  test("een wagen 10 minuten reserveren en weer annuleren", async ({ page }) => {
    await openApp(page);
    await loginAndGoToMap(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Reserveer 10 minuten/ }).click();
    await expect(page.getByText(/Gereserveerd · nog/)).toBeVisible();
    await page.getByRole("button", { name: "Sluiten en andere wagen kiezen" }).click();
    const bar = page.getByTestId("reservation-bar");
    await expect(bar).toContainText("is voor je gereserveerd");
    const nav = bar.getByTestId("reservation-nav");
    await expect(nav).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=51\.\d+,4\.\d+/);
    await expect(nav).toHaveAttribute("target", "_blank");
    await bar.getByRole("button", { name: "Annuleren" }).click();
    await expect(bar).toHaveCount(0);
  });

  test("reserveren kan niet zonder ingelogd te zijn", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    await expect(page.getByRole("button", { name: /Reserveer 10 minuten/ })).toHaveCount(0);
  });
});

test.describe("hulp en meldingen", () => {
  test("een melding doen met validatie en terugvinden bij Mijn ritten", async ({ page }) => {
    await openApp(page);
    await loginAndGoToMap(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Hulp nodig of iets melden/ }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Melding versturen" }).click();
    await expect(dialog.getByText("Kies een soort melding.")).toBeVisible();

    await dialog.getByText("Anders", { exact: true }).click();
    await dialog.getByRole("button", { name: "Melding versturen" }).click();
    await expect(dialog.getByText("Vertel kort wat er aan de hand is.")).toBeVisible();

    await dialog.getByLabel("Toelichting").fill("Het wiel zit los");
    await dialog.getByRole("button", { name: "Melding versturen" }).click();
    const ref = (await dialog.getByTestId("report-ref").innerText()).trim();
    expect(ref).toMatch(/^MEL-[A-Z0-9]{4}$/);
    await dialog.getByRole("button", { name: "Sluiten" }).last().click();

    await openMenu(page);
    await page.locator("button:visible", { hasText: "Mijn ritten" }).first().click();
    await expect(page.getByTestId("reports-list")).toContainText(ref);
  });

  test("de melding toont en bewaart het account van de melder", async ({ page }) => {
    await openApp(page);
    await loginAndGoToMap(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Hulp nodig of iets melden/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByTestId("report-reporter")).toContainText("eva.devries@voorbeeld.nl");
    await expect(dialog.getByTestId("report-reporter")).toContainText("Eva de Vries");
    await dialog.getByText("Schade", { exact: true }).click();
    await dialog.getByRole("button", { name: "Melding versturen" }).click();
    await expect(dialog.getByTestId("report-reporter-done")).toContainText("eva.devries@voorbeeld.nl");
  });

  test("zonder account kun je geen melding doen: eerst inloggen", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Hulp nodig of iets melden/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByTestId("help-login-required")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Melding versturen" })).toHaveCount(0);
    await expect(dialog.getByText("Het slot gaat niet open")).toBeVisible(); // tips blijven zichtbaar
    await dialog.getByTestId("help-login").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Demo: bekijk de app/ })).toBeVisible();
  });

  test("Escape sluit het hulpvenster", async ({ page }) => {
    await openApp(page);
    await (await firstFreePin(page)).click();
    await page.getByRole("button", { name: /Hulp nodig of iets melden/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("installeerbaar", () => {
  test("manifest en iconen zijn bereikbaar", async ({ page, request }) => {
    await openApp(page);
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    const res = await request.get(new URL(href, page.url()).toString());
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons) {
      const r = await request.get(new URL(icon.src, page.url()).toString());
      expect(r.ok(), icon.src).toBe(true);
    }
  });
});
