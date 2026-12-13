// File-name rules for scripts/backup.mts, kept apart so tests can import them without running a backup.
import { join } from "node:path";

/** Live (`fieldbook`) backups go in `backups`; any other database gets its own folder, so its backups never push live ones out of the newest 14. */
export function backupDir(base: string, database: string): string {
  return join(base, database === "fieldbook" ? "backups" : `backups-${database}`);
}

const FINISHED = /^fieldbook-\d{4}-\d{2}-\d{2}_\d{6}\.dump$/;

/** fieldbook-2026-12-03_030000.dump in local time: readable at a glance, and sorts oldest first. */
export function backupName(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return `fieldbook-${day}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.dump`;
}

/** The finished backups to delete so only the newest `keep` remain. Never .tmp or other files. */
export function backupsToPrune(names: string[], keep: number): string[] {
  const finished = names.filter((n) => FINISHED.test(n)).sort();
  return finished.slice(0, Math.max(0, finished.length - keep));
}
