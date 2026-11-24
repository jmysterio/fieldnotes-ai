import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env")) process.loadEnvFile(".env");

// Test-only password "e2e-owner-password". The app under test uses the throwaway test database.
const E2E_HASH =
  "scrypt:16384:8:1:yDWCaKKWftqrIGwmyOobow:04iaKekbMUG0DwSit8AcGvX8meA8xzJBpXqBF4XDvpKc8rdEBewJlnAMv5a_FNj3Ts2rbe491c86Zysi2Q1fng";
const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: `http://localhost:${PORT}`, ...devices["iPhone 15"], browserName: "chromium" },
  webServer: {
    command: `npm run start -- -p ${PORT}`, // needs `npm run build` first
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL!, OWNER_PASSWORD_HASH: E2E_HASH },
  },
});
