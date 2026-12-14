process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://lingua:lingua@localhost:5432/lingua_test";
import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

// Dùng Chromium cài sẵn nếu có (môi trường không tải được trình duyệt mới).
const preinstalled = "/opt/pw-browsers/chromium";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "off",
    launchOptions: existsSync(preinstalled) ? { executablePath: preinstalled } : {},
  },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? "postgresql://lingua:lingua@localhost:5432/lingua_test",
    },
  },
});
