// shortcut: one global counter in memory (single owner, single process); resets on restart. Upgrade to per-IP in the DB if the app is ever hosted.
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;
let fails = 0;
let lockedUntil = 0;

export const isLocked = () => Date.now() < lockedUntil;

export function recordFailure() {
  fails += 1;
  if (fails >= MAX_FAILS) {
    lockedUntil = Date.now() + LOCK_MS;
    fails = 0;
  }
}

export function resetFailures() {
  fails = 0;
  lockedUntil = 0;
}
