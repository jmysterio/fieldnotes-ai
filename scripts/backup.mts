// Backs up DATABASE_URL with pg_dump: writes a .tmp file, checks it reads back, renames it, keeps the newest 14.
// --drill also restores that backup into TEST_DATABASE_URL, compares row counts with the live database,
// and then empties the test tables so no real data stays there.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import postgres from "postgres";
import { backupDir, backupName, backupsToPrune } from "./backup-files.mts";

const KEEP = 14;

if (existsSync(".env")) process.loadEnvFile(".env");
const liveUrl = process.env.DATABASE_URL;
if (!liveUrl) throw new Error("DATABASE_URL is not set (see .env.example)");
const dir =
  process.env.BACKUP_DIR ??
  backupDir(join(homedir(), "Documents", "Input Data", "XRFieldbook"), decodeURIComponent(new URL(liveUrl).pathname.slice(1)));
const pgBin = process.env.PG_BIN ?? "C:\\Program Files\\PostgreSQL\\18\\bin";

// The Postgres tools read these, so the password stays off the command line and out of the logs.
function pgEnv(url: string) {
  const u = new URL(url);
  return {
    ...process.env,
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
  };
}

function run(tool: string, args: string[], url: string) {
  execFileSync(join(pgBin, tool), args, { env: pgEnv(url), stdio: ["ignore", "ignore", "inherit"] });
}

mkdirSync(dir, { recursive: true });
const name = backupName(new Date());
const file = join(dir, name);
const tmp = `${file}.tmp`;
try {
  run("pg_dump", ["--format=custom", `--file=${tmp}`], liveUrl);
  run("pg_restore", ["--list", tmp], liveUrl); // fails if the file is not a readable backup
  renameSync(tmp, file);
} catch (err) {
  rmSync(tmp, { force: true }); // never leave a half-written backup behind
  throw err;
}
for (const old of backupsToPrune(readdirSync(dir), KEEP)) rmSync(join(dir, old));
console.log(`Backup saved: ${name} (${Math.ceil(statSync(file).size / 1024)} KB) in ${dir}`);

if (process.argv.includes("--drill")) {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl) throw new Error("TEST_DATABASE_URL is not set");
  if (pgEnv(testUrl).PGDATABASE === pgEnv(liveUrl).PGDATABASE) {
    throw new Error("TEST_DATABASE_URL points at the live database; the drill would overwrite it");
  }
  const live = postgres(liveUrl, { max: 1, onnotice: () => {} });
  const test = postgres(testUrl, { max: 1, onnotice: () => {} });
  const tablesIn = async (sql: postgres.Sql) =>
    (await sql`select tablename from pg_tables where schemaname = 'public' order by 1`).map((r) => r.tablename as string);
  const countOf = async (sql: postgres.Sql, table: string) => Number((await sql`select count(*) from ${sql(table)}`)[0].count);
  try {
    run("pg_restore", ["--clean", "--if-exists", "--no-owner", "--exit-on-error", `--dbname=${pgEnv(testUrl).PGDATABASE}`, file], testUrl);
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
