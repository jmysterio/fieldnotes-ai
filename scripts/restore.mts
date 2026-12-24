// Puts a backup back into DATABASE_URL, replacing everything in it. For the owner to run after data loss.
// It needs the app stopped and the database's name typed in, and it backs up what's there first.
import { existsSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { createInterface } from "node:readline/promises";
import postgres from "postgres";
import { backupFolder, finishedBackups } from "./backup-files.mts";

if (existsSync(".env")) process.loadEnvFile(".env");
const { backUp, databaseIn, restoreInto } = await import("./pg-tools.mts"); // after .env, because it reads PG_BIN
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const stop = (why: string): never => {
  console.error(why);
  process.exit(1);
};

const dir = backupFolder(process.env);
const asked = process.argv[2];
if (!asked) {
  const names = existsSync(dir) ? finishedBackups(readdirSync(dir)) : [];
  stop(`Say which backup: npm run db:restore -- <file>\nIn ${dir}, newest last:\n${names.map((n) => `  ${n}`).join("\n") || "  none"}`);
}
const file = basename(asked) === asked ? join(dir, asked) : asked;
if (!existsSync(file)) stop(`There's no backup at ${file}. Nothing was changed.`);

const database = databaseIn(url);
const sql = postgres(url, { max: 1, onnotice: () => {} });
const [{ others }] = await sql`select count(*)::int as others from pg_stat_activity where datname = ${database} and pid <> pg_backend_pid()`;
await sql.end();
if (others > 0) stop(`Something is still using "${database}". Stop the app first. Nothing was changed.`);

const ask = createInterface({ input: process.stdin, output: process.stdout });
const typed = await ask.question(`This replaces everything in "${database}" with ${basename(file)}.\nThe data there now is backed up first. Type the database's name to go on: `);
ask.close();
if (typed.trim() !== database) stop("That's not its name. Nothing was changed.");

const before = backUp();
restoreInto(url, file);
console.log(`Restored ${basename(file)} into "${database}". To undo it: npm run db:restore -- ${basename(before)}`);
console.log("Now run: npm run db:migrate   (in case the backup is older than the app)");
console.log("Then:    npm run photos:check (photo files aren't in backups)");
