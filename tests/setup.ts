import { vi } from "vitest";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Tests always run against the throwaway test database, never the real one.
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.TEST_DATABASE_URL) throw new Error("TEST_DATABASE_URL is not set");
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
// Made-up words, set here so a real list in .env never reaches a test.
process.env.HOME_REDACTION_TERMS = "12 Fakehome Lane; zzhometown";
// A throwaway photo folder, never the owner's.
process.env.PHOTO_DATA_DIR = mkdtempSync(join(tmpdir(), "fieldbook-test-photos-"));

// It only runs inside a Next server. The browser tests use the real one.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
// No test may ever reach a paid AI service, or read the owner's map settings.
for (const name of ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_MODEL", "AI_PRICE_IN_PER_MTOK", "AI_PRICE_OUT_PER_MTOK", "AI_MONTHLY_CAP_USD", "GOOGLE_MAPS_EMBED_KEY", "MAP_PROXY_START"]) delete process.env[name];
