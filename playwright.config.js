import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  expect: { timeout: 10000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    viewport: { width: 390, height: 800 },
    // Geen echte locatie nodig: de tests gebruiken de testlocatie.
    permissions: [],
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 800 } } }],
  webServer: {
    // Zonder Google-sleutels, dus de tests draaien op de getekende reservekaart.
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: { VITE_GOOGLE_MAPS_API_KEY: "", VITE_GOOGLE_CLIENT_ID: "" },
  },
});
