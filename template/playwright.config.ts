import { defineConfig } from "@playwright/test";

const port = process.env.PLAYWRIGHT_PORT ?? "3054";
const baseURL = "http://127.0.0.1:" + port;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  webServer: {
    command: "node scripts/playwright-server.mjs",
    url: baseURL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE === "1",
    timeout: 180_000,
    env: {
      ...process.env,
      PLAYWRIGHT_PORT: port,
      CONTACT_DELIVERY: "memory",
      OTP_DELIVERY: "memory",
    },
  },
});
