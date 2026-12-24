// Runs the Postgres programs for backup.mts and restore.mts.
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { backupFolder, backupName } from "./backup-files.mts";

const pgBin = process.env.PG_BIN ?? "C:\\Program Files\\PostgreSQL\\18\\bin";
export const databaseIn = (url: string) => decodeURIComponent(new URL(url).pathname.slice(1));

// The Postgres tools read these, so the password stays off the command line and out of the logs.
function pgEnv(url: string) {
  const u = new URL(url);
  return {
    ...process.env,
    PGHOST: u.hostname,
    PGPORT: u.port || "5432",
    PGUSER: decodeURIComponent(u.username),
    PGPASSWORD: decodeURIComponent(u.password),
    PGDATABASE: databaseIn(u.href),
  };
}

/** Backs up DATABASE_URL: writes a .tmp file, checks it reads back, then renames it. Deletes no other backup. */
export function backUp(): string {
  const url = process.env.DATABASE_URL!;
  const dir = backupFolder(process.env);
  mkdirSync(dir, { recursive: true });
  const name = backupName(new Date());
  const file = join(dir, name);
  const tmp = `${file}.tmp`;
  const run = (tool: string, args: string[]) => execFileSync(join(pgBin, tool), args, { env: pgEnv(url), stdio: ["ignore", "ignore", "inherit"] });
  try {
    run("pg_dump", ["--format=custom", `--file=${tmp}`]);
    run("pg_restore", ["--list", tmp]); // fails if the file is not a readable backup
    renameSync(tmp, file);
  } catch (err) {
    rmSync(tmp, { force: true }); // never leave a half-written backup behind
    throw err;
  }
  console.log(`Backup saved: ${name} (${Math.ceil(statSync(file).size / 1024)} KB) in ${dir}`);
  return file;
}

// Tables from a newer version of the app aren't in an older backup, so emptying first is the only way to get exactly what was saved.
const EMPTY = `set client_min_messages = warning;
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname = 'public' loop execute format('drop table public.%I cascade', r.tablename); end loop;
  for r in select typname from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'public' and t.typtype = 'e' loop execute format('drop type public.%I', r.typname); end loop;
end $$;
drop schema if exists drizzle cascade;
`;

/** Replaces everything in a database with a backup, all or nothing: if any step fails, the database stays as it was. */
export function restoreInto(url: string, file: string): void {
  const sql = execFileSync(join(pgBin, "pg_restore"), ["--no-owner", "--file=-", file], { maxBuffer: Infinity, stdio: ["ignore", "pipe", "inherit"] });
  execFileSync(join(pgBin, "psql"), ["--no-psqlrc", "--quiet", "--single-transaction", "--set=ON_ERROR_STOP=1", "--file=-"], {
    env: pgEnv(url),
    input: Buffer.concat([Buffer.from(EMPTY), sql]),
    stdio: ["pipe", "ignore", "inherit"],
  });
}
