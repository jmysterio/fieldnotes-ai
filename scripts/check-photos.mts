// Compares the photo folder with the database, for after a crash or a restore. It only reports.
// --fix deletes leftovers over an hour old: this app's copies that no photo points to, and uploads that never finished.
// It never deletes a photo's record, or any file the app didn't name.
import { existsSync } from "node:fs";
import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import postgres from "postgres";
import { idInName, photoDir, photoFile, SIZES, uploadDir } from "../src/lib/photos/files.ts";

if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
const HOUR = 60 * 60 * 1000;

const dir = await photoDir();
const names = await readdir(dir); // before the database, so a photo added meanwhile can't look like a leftover
const uploads = existsSync(uploadDir()) ? (await readdir(uploadDir())).filter((n) => n.endsWith(".upload")) : [];
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
const ids = new Set((await sql`select id from photos`).map((r) => r.id as string));
await sql.end();

const missing = [...ids].filter((id) => SIZES.some((size) => !names.includes(photoFile(id, size))));
const leftovers = [
  ...names.filter((n) => idInName(n) && (n.endsWith(".tmp") || !ids.has(idInName(n)!))).map((n) => join(dir, n)),
  ...uploads.map((n) => join(uploadDir(), n)),
];
const old: string[] = [];
for (const f of leftovers) if (Date.now() - (await stat(f)).mtimeMs > HOUR) old.push(f);

console.log(`${ids.size} photos. ${missing.length} with a missing file. ${old.length} leftover files.`);
for (const id of missing) console.log(`Missing a file: photo ${id}`);
if (process.argv.includes("--fix")) {
  for (const f of old) await rm(f, { force: true });
  console.log(`Deleted ${old.length} leftover files.`);
} else if (old.length) {
  console.log("Run again with --fix to delete the leftovers.");
}
if (missing.length) process.exitCode = 1;
