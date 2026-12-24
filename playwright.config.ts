import { existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env")) process.loadEnvFile(".env");

// Test-only password "e2e-owner-password". The app under test uses the throwaway test database.
const E2E_HASH =
  "scrypt:16384:8:1:yDWCaKKWftqrIGwmyOobow:04iaKekbMUG0DwSit8AcGvX8meA8xzJBpXqBF4XDvpKc8rdEBewJlnAMv5a_FNj3Ts2rbe491c86Zysi2Q1fng";
const PORT = 3100;
// A throwaway photo folder, never the owner's.
const PHOTOS = join(tmpdir(), "fieldbook-e2e-photos");
mkdirSync(PHOTOS, { recursive: true });

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1, // the tests share one database, and some look at which trip is newest
  use: { baseURL: `http://localhost:${PORT}`, ...devices["iPhone 15"], browserName: "chromium" },
  // Screenshot checks compare pages to saved pictures. They run in CI's "Screenshots" job, inside the
  // pinned Playwright image (same browser and fonts every run) on a fresh database, so empty pages stay empty.
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", maxDiffPixelRatio: 0.01 } },
  projects: [
    { name: "e2e", testIgnore: /screenshots\.spec\.ts/ },
    { name: "screenshots", testMatch: /screenshots\.spec\.ts/ },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`, // needs `npm run build` first
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL!, OWNER_PASSWORD_HASH: E2E_HASH, HOME_REDACTION_TERMS: "zzhometown", PHOTO_DATA_DIR: PHOTOS, ANTHROPIC_API_KEY: "", GOOGLE_MAPS_EMBED_KEY: "fake-key", MAP_PROXY_START: "Fakeville Visitor Center", BACKUP_DIR: join(tmpdir(), "fieldbook-e2e-no-backups") },
  },
});
