import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { backupDir, backupFolder, backupName, backupsToKeep, backupsToPrune, lastBackup } from "../../scripts/backup-files.mts";

describe("backupDir", () => {
  it("keeps live backups in backups/ and gives any other database its own folder", () => {
    expect(backupDir("base", "fieldbook")).toBe(join("base", "backups"));
    expect(backupDir("base", "fieldbook_dev")).toBe(join("base", "backups-fieldbook_dev"));
  });
});

describe("settings", () => {
  const DATABASE_URL = "postgres://u:p@localhost/fieldbook_dev";
  it("uses BACKUP_DIR, but never a folder inside the app", () => {
    expect(backupFolder({ DATABASE_URL })).toContain("backups-fieldbook_dev");
    expect(backupFolder({ DATABASE_URL, BACKUP_DIR: tmpdir() })).toBe(tmpdir());
    for (const bad of [process.cwd(), join(process.cwd(), "public", "b"), "backups"]) expect(() => backupFolder({ DATABASE_URL, BACKUP_DIR: bad })).toThrow("outside the app");
  });
  it("keeps 14 unless told otherwise, and stops at a typo", () => {
    expect(backupsToKeep({})).toBe(14);
    expect(backupsToKeep({ BACKUP_KEEP: "30" })).toBe(30);
    for (const bad of ["0", "-1", "1.5", "lots"]) expect(() => backupsToKeep({ BACKUP_KEEP: bad })).toThrow("whole number");
  });
});

describe("lastBackup", () => {
  it("finds the newest finished backup", () => {
    expect(lastBackup(["fieldbook-2026-12-03_040506.dump", "fieldbook-2026-12-02_040506.dump", "fieldbook-2026-12-09_040506.dump.tmp", "notes.txt"])).toEqual(new Date(2026, 11, 3, 4, 5, 6));
    expect(lastBackup(["notes.txt"])).toBeNull();
  });
});

describe("backup file names", () => {
  it("names a backup by local date and time", () => {
    expect(backupName(new Date(2026, 11, 3, 4, 5, 6))).toBe("fieldbook-2026-12-03_040506.dump");
  });
});

describe("backupsToPrune", () => {
  it("removes only the oldest finished backups past the limit", () => {
    const names = [
      "fieldbook-2026-12-03_030000.dump",
      "fieldbook-2026-12-01_030000.dump",
      "fieldbook-2026-12-02_030000.dump",
    ];
    expect(backupsToPrune(names, 2)).toEqual(["fieldbook-2026-12-01_030000.dump"]);
  });

  it("never touches unfinished or unrelated files", () => {
    const names = ["fieldbook-2026-12-01_030000.dump.tmp", "notes.txt", "fieldbook-2026-12-02_030000.dump"];
    expect(backupsToPrune(names, 0)).toEqual(["fieldbook-2026-12-02_030000.dump"]);
  });

  it("removes nothing while there are fewer backups than the limit", () => {
    expect(backupsToPrune(["fieldbook-2026-12-01_030000.dump"], 14)).toEqual([]);
  });
});
