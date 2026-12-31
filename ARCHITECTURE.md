# ARCHITECTURE.md

What this app is and how it's built. Keep it short. Update it when the architecture changes, and log why in `docs/decisions.md`. The original design, threat model and planned features are in `docs/architecture/ARCHITECTURE.md` (written before any code, so parts are plans, not facts).

## What it is
XR Fieldbook: a private trip, photo and story journal for one owner's motorcycle rides in Northeast Ohio. The owner plans trips and stops on the laptop or iPhone, then turns them into posts.

## How it runs
- Where: the owner's Windows laptop, used from the iPhone over Tailscale (tailnet only, never Funnel).
- Live folder: `%USERPROFILE%\Apps\fieldnotes-ai-live` (from `scripts/deploy.config.ps1`). Only `/deploy` changes it.
- Live app: `npm run start:tailnet` on 127.0.0.1:3000, run by the Windows task "XR Fieldbook app" (no window; starts with Windows, before anyone signs in; restarts the app about 10 seconds after a crash). Live URL: `https://<laptop>.<tailnet>.ts.net:8443`.
- Dev (the repo folder): `npm run dev:lan` on port 3001 while building. Owner phone checks of a release branch: `npm run build && npm run start:check` (127.0.0.1:3001), opened at `https://<laptop>.<tailnet>.ts.net:10000`.
- Tailscale serve entries: 8443 -> 127.0.0.1:3000 (live), 10000 -> 127.0.0.1:3001 (dev check). The 443 entry belongs to another app.
- The app task has no window on purpose: closing the old task's window took the app down. To set it up again, run this in an administrator PowerShell window (it replaces the task if it exists). It matches the task on the laptop (checked 2026-12-31) and comes from the example in Agent Hub's `devops/template/scripts/deploy.config.ps1`:
  ```powershell
  $dir = Join-Path $env:USERPROFILE 'Apps\fieldnotes-ai-live'
  New-Item -ItemType Directory -Force "$dir\.deploy" | Out-Null
  $loop = "while (`$true) { cmd /c 'npm run start:tailnet >> .deploy\app.log 2>&1'; Start-Sleep 10 }"
  $code = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($loop))
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -WorkingDirectory $dir -Argument "-NoProfile -EncodedCommand $code"
  $who = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType S4U -RunLevel Limited
  $when = New-ScheduledTaskTrigger -AtStartup
  $settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
  Register-ScheduledTask -TaskName 'XR Fieldbook app' -Action $action -Principal $who -Trigger $when -Settings $settings -Force
  tailscale set --unattended=true
  ```
  The last line keeps Tailscale connected after you sign out of Windows; without it the phone loses the app. `S4U` runs the task signed in or not, with no password stored.
  Next, stop any app still answering on 3000, then start the task with `Start-ScheduledTask -TaskName 'XR Fieldbook app'`. Remove it with `Unregister-ScheduledTask -TaskName 'XR Fieldbook app'`.
- If the live folder is ever rebuilt from scratch: stop any app answering on 3000 first (or `/deploy` reports "Already live and healthy"), and copy the live `.env` in when `/deploy` stops with "No .env".

## Stack
- Language and framework: TypeScript, Next.js 16 (App Router, server actions), React 19, Tailwind 4.
- Database: PostgreSQL 18, a local Windows service listening on localhost only. Live: `fieldbook`. Dev: `fieldbook_dev`, owned by the same `fieldbook` user (that user can't create databases; the `postgres` admin user can). Tests: the database in `TEST_DATABASE_URL`.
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
- What's stored: owner sessions, trips, stops, destinations (with a private flag), source links and shot lists. Photos: two small copies each in `PHOTO_DATA_DIR`, outside the repo; the database holds the time, camera, stop label and clock fix. Code: `src/lib/photos/`.
- Backups: the Windows task "XR Fieldbook nightly backup" runs `npm run db:backup` at 3 a.m. into `Documents\Input Data\XRFieldbook\backups\` (newest 14 kept). `/deploy` takes one before every deploy.
- Restore steps: README, Backups section. General recovery: `docs/recovery.md`.
- Route map: `src/lib/route-map.ts` builds the address of Google's embedded map from public stops only, starting at `MAP_PROXY_START`. The browser loads it when asked.
- Export: "Download my data" on the Trips page (`/api/export`, versioned JSON, or a ZIP with photos; layout in `docs/export-format.md`; private places and route links left out; stops if the text names a private place).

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
- Every page, route and server action checks the login first. Private places stay out of exports. `src/lib/home-guard.ts` refuses home words on every save.
- Never in the repo: real photos, the database, `.env`, backups.
