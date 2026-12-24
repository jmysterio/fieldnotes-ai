import { readdir } from "node:fs/promises";
import { backupFolder, lastBackup } from "../../scripts/backup-files.mts";

const DAY = 24 * 60 * 60 * 1000;

/** One line about this database's newest backup. It only reads file names, and a missing folder never breaks the page. */
export async function backupNote(): Promise<{ text: string; late: boolean }> {
  let last: Date | null = null;
  try {
    last = lastBackup(await readdir(backupFolder(process.env)));
  } catch {} // no folder, or a drive that isn't plugged in: same answer as no backup
  if (!last) return { text: "No backup found.", late: true };
  const when = last.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  const late = Date.now() - last.getTime() > 2 * DAY; // it runs nightly, and one missed night can just be a laptop that was off
  return { text: `Last backup: ${when}.${late ? " It should run every night, so check the backup task." : ""}`, late };
}
