import { test, expect } from "@playwright/test";
import { openApp, openMenu, demoLogin } from "./helpers.js";

async function toProfile(page) {
  await openMenu(page);
  await page.getByTestId("nav-profile-mobile").click();
  await expect(page.getByTestId("profile-page")).toBeVisible();
}

test.describe("profiel", () => {
  test("Profiel staat alleen in het menu als je bent ingelogd, en Uitloggen staat niet meer in het menu", async ({ page }) => {
    await openApp(page);
    await openMenu(page);
    await expect(page.getByTestId("nav-profile-mobile")).toHaveCount(0);
    await page.getByRole("button", { name: "Menu" }).click(); // sluiten
    await demoLogin(page);
    await openMenu(page);
    await expect(page.getByTestId("nav-profile-mobile")).toBeVisible();
    await expect(page.locator("button:visible", { hasText: /^Uitloggen$/ })).toHaveCount(0);
  });

  test("toont naam en e-mailadres en het menu met alle onderdelen", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toProfile(page);
    await expect(page.getByTestId("profile-name")).toHaveText("Eva de Vries");
    await expect(page.getByTestId("profile-email")).toHaveText("eva.devries@voorbeeld.nl");
    for (const key of ["map", "trips", "settings", "guide", "about"]) {
      await expect(page.getByTestId(`profile-${key}`)).toBeVisible();
    }
    await expect(page.getByTestId("profile-logout")).toBeVisible();
  });

  test("menu-item Kaart brengt je naar de kaart", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toProfile(page);
    await page.getByTestId("profile-map").click();
    await expect(page.getByTestId("pin").first()).toBeVisible();
  });

  test("menu-items openen Mijn ritten, Handleiding en Over Rolly", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toProfile(page);
    await page.getByTestId("profile-trips").click();
    await expect(page.getByRole("heading", { name: "Mijn ritten" })).toBeVisible();
    await toProfile(page);
    await page.getByTestId("profile-guide").click();
    await expect(page.getByTestId("guide-page")).toBeVisible();
    await toProfile(page);
    await page.getByTestId("profile-about").click();
    await expect(page.getByText("Voor wie is Rolly bedoeld?")).toBeVisible();
  });

  test("Uitloggen op het profiel brengt je naar de kaart, uitgelogd", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toProfile(page);
    await page.getByTestId("profile-logout").click();
    await expect(page.getByTestId("pin").first()).toBeVisible();
    await openMenu(page);
    await expect(page.getByTestId("nav-profile-mobile")).toHaveCount(0);
    await expect(page.locator("button:visible", { hasText: "Inloggen" }).first()).toBeVisible();
  });
});

test.describe("handleiding", () => {
  test("legt de stappen, tarieven en veelgestelde vragen uit", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toProfile(page);
    await page.getByTestId("profile-guide").click();
    await expect(page.getByTestId("guide-step")).toHaveCount(7);
    await expect(page.getByTestId("guide-tariffs").locator("tbody tr")).toHaveCount(5);
    await expect(page.getByTestId("guide-tariffs")).toContainText("Puck");
    await expect(page.getByTestId("guide-tariffs")).toContainText("€0,15");
    const faq = page.getByTestId("guide-faq").first();
    await faq.locator("summary").click();
    await expect(faq).toContainText("6 cijfers");
    await page.getByRole("button", { name: /Terug naar profiel/ }).click();
    await expect(page.getByTestId("profile-page")).toBeVisible();
  });
});

test.describe("handleiding voor iedereen", () => {
  test("staat in het menu voor bezoekers zonder account", async ({ page }) => {
    await openApp(page);
    await openMenu(page);
    await page.getByTestId("nav-guide-mobile").click();
    await expect(page.getByTestId("guide-page")).toBeVisible();
    await expect(page.getByTestId("guide-step")).toHaveCount(7);
    await page.getByRole("button", { name: /Terug naar de kaart/ }).click(); // uitgelogd: terug naar de kaart
    await expect(page.getByTestId("pin").first()).toBeVisible();
  });

  test("staat in het bureaubladmenu", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openApp(page);
    await page.getByTestId("nav-guide").click();
    await expect(page.getByTestId("guide-page")).toBeVisible();
  });

  test("is bereikbaar vanaf de pagina Over Rolly", async ({ page }) => {
    await openApp(page);
    await openMenu(page);
    await page.locator("button:visible", { hasText: "Over Rolly" }).first().click();
    await page.getByTestId("about-guide").click();
    await expect(page.getByTestId("guide-page")).toBeVisible();
  });
});

test.describe("instellingen en account verwijderen", () => {
  async function toSettings(page) {
    await toProfile(page);
    await page.getByTestId("profile-settings").click();
    await expect(page.getByTestId("settings-page")).toBeVisible();
  }

  test("toont de accountgegevens en de opslagstatus", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toSettings(page);
    await expect(page.getByTestId("settings-page")).toContainText("eva.devries@voorbeeld.nl");
    await expect(page.getByTestId("settings-storage")).toContainText("Demo-modus");
    await page.getByTestId("settings-edit").click();
    await expect(page.getByText("Automatische incasso actief").first()).toBeVisible();
  });

  test("verwijderen vraagt eerst om bevestiging en kan worden geannuleerd", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toSettings(page);
    await page.getByTestId("delete-account").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const confirm = dialog.getByTestId("delete-confirm");
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel("Bevestigingswoord").fill("verwijder me");
    await expect(confirm).toBeDisabled(); // alleen het exacte woord telt
    await dialog.getByRole("button", { name: "Annuleren" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("settings-page")).toBeVisible();
    await openMenu(page);
    await expect(page.getByTestId("nav-profile-mobile")).toBeVisible(); // nog steeds ingelogd
  });

  test("account verwijderen wist alles en logt uit", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toSettings(page);
    await page.getByTestId("delete-account").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Bevestigingswoord").fill("verwijder");
    await dialog.getByTestId("delete-confirm").click();

    await expect(page.getByTestId("pin").first()).toBeVisible(); // terug op de kaart
    await expect(page.getByTestId("sync-msg")).toContainText("verwijderd");
    await openMenu(page);
    await expect(page.getByTestId("nav-profile-mobile")).toHaveCount(0);

    // het account bestaat niet meer: inloggen met het oude e-mailadres lukt niet
    await page.locator("button:visible", { hasText: "Inloggen" }).first().click();
    await page.getByLabel("E-mailadres").first().fill("eva.devries@voorbeeld.nl");
    await page.getByLabel("Wachtwoord").first().fill("Demo#2026");
    await page.getByRole("button", { name: /^Inloggen$/ }).last().click();
    await expect(page.getByText("Er is nog geen account met dit e-mailadres.")).toBeVisible();
    await expect(page.getByTestId("profile-page")).toHaveCount(0);
  });

  test("Escape sluit het bevestigingsvenster", async ({ page }) => {
    await openApp(page);
    await demoLogin(page);
    await toSettings(page);
    await page.getByTestId("delete-account").click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
