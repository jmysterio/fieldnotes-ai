import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { backupDir, backupName, backupsToPrune } from "../../scripts/backup-files.mts";

describe("backupDir", () => {
  it("keeps live backups in backups/ and gives any other database its own folder", () => {
    expect(backupDir("base", "fieldbook")).toBe(join("base", "backups"));
    expect(backupDir("base", "fieldbook_dev")).toBe(join("base", "backups-fieldbook_dev"));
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
