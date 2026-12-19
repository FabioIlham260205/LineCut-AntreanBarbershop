import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: [
    ["list"],
    ["allure-playwright", { resultsDir: "allure-results", detail: true }],
  ],
  use: {
    baseURL: "http://localhost:5173",
    viewport: { width: 1440, height: 900 },
    headless: false,
    video: { mode: "on", size: { width: 1440, height: 900 } },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev:frontend -- --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
