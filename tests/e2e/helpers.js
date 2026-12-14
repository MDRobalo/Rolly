import { expect } from "@playwright/test";

export async function openApp(page) {
  // Locatie altijd weigeren: tests gebruiken de testlocatie.
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => err({ code: 1 });
  });
  await page.goto("/");
  await expect(page.getByTestId("pin").first()).toBeVisible();
}

export async function openMenu(page) {
  await page.getByRole("button", { name: "Menu" }).click();
}

export async function demoLogin(page) {
  await openMenu(page);
  await page.locator("button:visible", { hasText: "Inloggen" }).first().click();
  await page.getByRole("button", { name: /Demo: bekijk de app/ }).click();
}

export async function firstFreePin(page) {
  return page.locator('[data-testid="pin"][data-busy="false"]').first();
}
