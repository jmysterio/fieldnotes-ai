# ARCHITECTURE.md

What this app is and how it's built. Keep it short. Update it when the architecture changes, and log why in `docs/decisions.md`. The original design, threat model and planned features are in `docs/architecture/ARCHITECTURE.md` (written before any code, so parts are plans, not facts).

## What it is
XR Fieldbook: a private trip, photo and story journal for one owner's motorcycle rides in Northeast Ohio. The owner plans trips and stops on the laptop or iPhone, then turns them into posts.

## How it runs
- Where: the owner's Windows laptop, used from the iPhone over Tailscale (tailnet only, never Funnel).
- Live folder: `%USERPROFILE%\Apps\fieldnotes-ai-live` (from `scripts/deploy.config.ps1`). Only `/deploy` changes it.
- Live app: `npm run start:tailnet` on 127.0.0.1:3000, run by the Windows task "XR Fieldbook app" (on demand, no trigger, so it doesn't start at sign-in yet). Live URL: `https://<laptop>.<tailnet>.ts.net:8443`.
- Dev (the repo folder): `npm run dev:lan` on port 3001 while building. Owner phone checks of a release branch: `npm run build && npm run start:check` (127.0.0.1:3001), opened at `https://<laptop>.<tailnet>.ts.net:10000`.
- Tailscale serve entries: 8443 -> 127.0.0.1:3000 (live), 10000 -> 127.0.0.1:3001 (dev check). The 443 entry belongs to another app.
- The app task was created once with:
  ```powershell
  $dir = Join-Path $env:USERPROFILE 'Apps\fieldnotes-ai-live'
  $action = New-ScheduledTaskAction -Execute 'cmd.exe' -Argument '/c (if not exist .deploy mkdir .deploy) & npm run start:tailnet > .deploy\app.log 2>&1' -WorkingDirectory $dir
  $settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName 'XR Fieldbook app' -Action $action -Settings $settings
  ```
  Remove it with `Unregister-ScheduledTask -TaskName 'XR Fieldbook app'`.
- **First deploy (one time, in this order; delete this list when done):**
  1. In the repo folder, `npm run db:backup` (it still points at the live database).
  2. Stop the app running from the repo folder. If it still answers on 3000, `/deploy` reports "Already live and healthy" and never starts the live folder's copy.
  3. `/deploy`. It clones the live folder, then stops with "No .env". The owner copies the repo's `.env` into the live folder, then runs `/deploy` again.
  4. Point the "XR Fieldbook nightly backup" task's working folder at the live folder.
  5. Only then: create `fieldbook_dev`, point the repo's `.env` at it, and run `npm run db:migrate` there.

## Stack
- Language and framework: TypeScript, Next.js 16 (App Router, server actions), React 19, Tailwind 4.
- Database: PostgreSQL 18, a local Windows service listening on localhost only. Live: `fieldbook`. Dev: `fieldbook_dev` (not switched yet: until first-deploy step 5 is done, the repo folder still uses the live database). Tests: the database in `TEST_DATABASE_URL`.
- Key libraries: Drizzle ORM + drizzle-kit (schema and migrations), postgres.js, Vitest, Playwright.

## Folders
```
src/app/          pages, API routes (/api/health, /api/export, login), server actions
src/lib/auth/     owner login and sessions
src/lib/db/       Drizzle schema and database client
drizzle/          SQL migrations (npm run db:generate makes them)
scripts/          migrate, backup, owner password, deploy
tests/            unit, integration (real test database), e2e (Playwright)
docs/             decisions, recovery, feature specs, product and learning notes
```

## Data
- What's stored: owner sessions, trips, stops, destinations (with a private flag), source links and shot lists. No photos yet. Media will live in `%USERPROFILE%\XRFieldbookData\`, never in the repo.
- Backups: the Windows task "XR Fieldbook nightly backup" runs `npm run db:backup` at 3 a.m. into `Documents\Input Data\XRFieldbook\backups\` (newest 14 kept). `/deploy` takes one before every deploy.
- Restore steps: README, Backups section. General recovery: `docs/recovery.md`.
- Export: "Download my data" on the Trips page (`/api/export`, JSON, private places left out).

## Outside services and keys
Names only, never values. Keys live in `.env` (git-ignored).
- `DATABASE_URL`, `TEST_DATABASE_URL`: local Postgres. `OWNER_PASSWORD_HASH`: the owner's login hash. Optional: `BACKUP_DIR`, `PG_BIN`.
- Tailscale (free plan) for phone access. No paid services and no cloud AI yet.

## Tests
- How to run: `npm test` (unit + integration, needs `TEST_DATABASE_URL`), `npm run build && npm run e2e` (Playwright on port 3100). CI runs lint, typecheck, migrations, both test sets and the build.
- What's covered: login, sessions and lockout, signed-out access to every route, trip and stop actions, route links, shot lists, the export, backup file naming.

## Constraints
- Works on iPhone Safari at 393 px. One owner, no multi-user.
- Runs on the laptop only. $0-5 a month in total.
- Every page, route and server action checks the login first. Private places stay out of exports.
- Never in the repo: real photos, the database, `.env`, backups.
