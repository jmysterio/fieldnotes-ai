// Where backups live and what they're called. Kept apart so the app and the tests can use it without running a backup.
import { homedir } from "node:os";
import { isAbsolute, join, relative } from "node:path";

type Env = Record<string, string | undefined>;

/** Live (`fieldbook`) backups go in `backups`; any other database gets its own folder, so its backups never push live ones out of the newest ones. */
export function backupDir(base: string, database: string): string {
  return join(base, database === "fieldbook" ? "backups" : `backups-${database}`);
}

/** BACKUP_DIR (one folder per database), or the usual place. Never inside the app's own folder, where Git could pick backups up. */
export function backupFolder(env: Env): string {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  const dir = env.BACKUP_DIR?.trim() || backupDir(join(homedir(), "Documents", "Input Data", "XRFieldbook"), decodeURIComponent(new URL(env.DATABASE_URL).pathname.slice(1)));
  const fromApp = relative(/* turbopackIgnore: true */ process.cwd(), dir);
  if (!isAbsolute(dir) || (!fromApp.startsWith("..") && !isAbsolute(fromApp))) throw new Error("BACKUP_DIR must be a full path outside the app's folder");
  return dir;
}

/** How many backups to keep: BACKUP_KEEP, or 14. A typo stops the backup, because guessing could delete old ones. */
export function backupsToKeep(env: Env): number {
  const keep = Number(env.BACKUP_KEEP?.trim() || 14);
  if (!Number.isInteger(keep) || keep < 1) throw new Error("BACKUP_KEEP must be a whole number, 1 or more");
  return keep;
}

const FINISHED = /^fieldbook-(\d{4})-(\d{2})-(\d{2})_(\d{2})(\d{2})(\d{2})\.dump$/;

/** fieldbook-2026-12-03_030000.dump in local time: readable at a glance, and sorts oldest first. */
export function backupName(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  return `fieldbook-${day}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.dump`;
}

/** Finished backups, oldest first. Never .tmp or other files. */
export const finishedBackups = (names: string[]) => names.filter((n) => FINISHED.test(n)).sort();

/** The finished backups to delete so only the newest `keep` remain. */
export function backupsToPrune(names: string[], keep: number): string[] {
  const finished = finishedBackups(names);
  return finished.slice(0, Math.max(0, finished.length - keep));
}

/** When the newest finished backup was made, or null if there is none. */
export function lastBackup(names: string[]): Date | null {
  const [, y, mo, d, h, mi, s] = finishedBackups(names).at(-1)?.match(FINISHED)?.map(Number) ?? [];
  return y ? new Date(y, mo - 1, d, h, mi, s) : null;
}
