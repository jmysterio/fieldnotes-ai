// Backs up DATABASE_URL and keeps the newest BACKUP_KEEP (14).
// --drill also restores that backup into TEST_DATABASE_URL, compares row counts with the live database,
// and then empties the test tables so no real data stays there.
import { existsSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import postgres from "postgres";
import { backupsToKeep, backupsToPrune } from "./backup-files.mts";

if (existsSync(".env")) process.loadEnvFile(".env");
const { backUp, databaseIn, restoreInto } = await import("./pg-tools.mts"); // after .env, because it reads PG_BIN
const liveUrl = process.env.DATABASE_URL;
if (!liveUrl) throw new Error("DATABASE_URL is not set (see .env.example)");
const keep = backupsToKeep(process.env);

const file = backUp();
const dir = dirname(file);
for (const old of backupsToPrune(readdirSync(dir), keep)) rmSync(join(dir, old));

if (process.argv.includes("--drill")) {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) throw new Error("TEST_DATABASE_URL is not set");
  if (databaseIn(testUrl) === databaseIn(liveUrl)) {
    throw new Error("TEST_DATABASE_URL points at the live database; the drill would overwrite it");
  }
  const live = postgres(liveUrl, { max: 1, onnotice: () => {} });
  const test = postgres(testUrl, { max: 1, onnotice: () => {} });
  const tablesIn = async (sql: postgres.Sql) =>
    (await sql`select tablename from pg_tables where schemaname = 'public' order by 1`).map((r) => r.tablename as string);
  const countOf = async (sql: postgres.Sql, table: string) => Number((await sql`select count(*) from ${sql(table)}`)[0].count);
  try {
    restoreInto(testUrl, file);
    let same = true;
    for (const table of await tablesIn(live)) {
      const [a, b] = [await countOf(live, table), await countOf(test, table)];
      console.log(`${table}: live ${a}, restored ${b}${a === b ? "" : "  <-- DIFFERENT"}`);
      if (a !== b) same = false;
    }
    console.log(same ? "Restore drill passed." : "Restore drill FAILED: row counts differ.");
    if (!same) process.exitCode = 1;
  } finally {
    const tables = await tablesIn(test);
    if (tables.length) await test`truncate ${test(tables)} cascade`;
    console.log("Test database emptied.");
    await live.end();
    await test.end();
  }
}
