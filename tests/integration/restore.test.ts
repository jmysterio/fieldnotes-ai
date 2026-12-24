import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { backupName, finishedBackups } from "../../scripts/backup-files.mts";
import { backupNote } from "@/lib/backups";

const url = process.env.DATABASE_URL!;
const name = new URL(url).pathname.slice(1);
const pgBin = process.env.PG_BIN ?? "C:\\Program Files\\PostgreSQL\\18\\bin";
const hasTools = existsSync(join(pgBin, "psql.exe")) || existsSync(join(pgBin, "psql")); // the CI machine has no matching version
const dir = mkdtempSync(join(tmpdir(), "fieldbook-backups-"));

/** The real scripts, run the way the owner runs them. */
const run = (script: string, args: string[] = [], typed = "", env = {}) => {
  const r = spawnSync(process.execPath, [`scripts/${script}.mts`, ...args], { input: typed, encoding: "utf8", env: { ...process.env, BACKUP_DIR: dir, ...env } });
  return { ok: r.status === 0, said: r.stdout + r.stderr };
};
async function using<T>(work: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    return await work(sql);
  } finally {
    await sql.end();
  }
}
const titles = () => using(async (sql) => (await sql`select title from trips order by title`).map((r) => r.title));
const backups = () => finishedBackups(readdirSync(dir));

vi.setConfig({ testTimeout: 30_000 }); // each test runs the real Postgres programs several times

beforeAll(() => {
  if (!name.includes("test")) throw new Error("this test replaces a whole database, so it only runs on the test one");
});
beforeEach(async () => {
  for (const f of readdirSync(dir)) rmSync(join(dir, f));
  await using((sql) => sql`truncate trips, destinations cascade`);
  await using((sql) => sql`insert into trips (title) values ('Saved')`);
});
afterAll(async () => {
  rmSync(dir, { recursive: true });
  await using((sql) => sql`drop table if exists from_a_newer_version`);
  await using((sql) => sql`truncate trips cascade`);
});

it.skipIf(!hasTools)("restores exactly what was backed up, and can be undone", async () => {
  expect(run("backup").ok).toBe(true);
  const [saved] = backups();
  await using((sql) => sql`insert into trips (title) values ('Later')`);
  await using((sql) => sql`create table from_a_newer_version (id int)`);

  const r = run("restore", [saved], `${name}\n`);
  expect(r.said).toContain(`Restored ${saved}`);
  expect(await titles()).toEqual(["Saved"]);
  expect(await using((sql) => sql`select to_regclass('from_a_newer_version') as t`)).toMatchObject([{ t: null }]);
  expect(await using((sql) => sql`select count(*)::int as n from drizzle.__drizzle_migrations`)).not.toMatchObject([{ n: 0 }]);
  expect(r.said).not.toContain(new URL(url).password);

  const before = backups().find((f) => f !== saved)!;
  expect(run("restore", [before], `${name}\n`).ok).toBe(true);
  expect(await titles()).toEqual(["Later", "Saved"]);
});

it.skipIf(!hasTools)("changes nothing for a wrong name, no answer, a missing file, a damaged one, or while the app runs", async () => {
  run("backup");
  const [saved] = backups();
  await using((sql) => sql`insert into trips (title) values ('Later')`);
  expect(run("restore", [saved], "yes\n").ok).toBe(false);
  expect(run("restore", [saved]).ok).toBe(false);
  expect(run("restore", ["nope.dump"], `${name}\n`).said).toContain("no backup at");
  expect(run("restore").said).toContain(saved); // no file named: it lists them
  await using(async (sql) => {
    await sql`select 1`;
    expect(run("restore", [saved], `${name}\n`).said).toContain("Stop the app first");
  });
  writeFileSync(join(dir, "broken.dump"), "not a backup");
  expect(run("restore", ["broken.dump"], `${name}\n`).ok).toBe(false);
  expect(await titles()).toEqual(["Later", "Saved"]);
});

it.skipIf(!hasTools)("a backup made before a restore never deletes the one being restored", async () => {
  run("backup");
  const [oldest] = backups();
  for (let i = 1; i <= 3; i++) writeFileSync(join(dir, backupName(new Date(Date.now() + i * 60_000))), "newer");
  expect(run("restore", [oldest], `${name}\n`, { BACKUP_KEEP: "2" }).ok).toBe(true);
  expect(backups()).toContain(oldest);
  run("backup", [], "", { BACKUP_KEEP: "2" });
  expect(backups()).toHaveLength(2);
});

it("the app says when the last backup was, and speaks up when it's late or missing", async () => {
  process.env.BACKUP_DIR = dir;
  expect(await backupNote()).toEqual({ text: "No backup found.", late: true });
  writeFileSync(join(dir, backupName(new Date(Date.now() - 3 * 86_400_000))), "");
  expect((await backupNote()).text).toContain("check the backup task");
  writeFileSync(join(dir, backupName(new Date())), "");
  expect(await backupNote()).toMatchObject({ text: expect.stringMatching(/^Last backup: .*\d [AP]M\.$/), late: false });
  process.env.BACKUP_DIR = join(dir, "gone");
  expect((await backupNote()).late).toBe(true);
});
