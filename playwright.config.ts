import "dotenv/config";
import { defineConfig } from "@playwright/test";

const PORT = 3400;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    // "localhost", not 127.0.0.1: server actions are rejected on 127.0.0.1 (allowedDevOrigins).
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    locale: "ar-SA",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command: `node node_modules/next/dist/bin/next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { OTP_PROVIDER: "console", STORAGE_DRIVER: "local", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
