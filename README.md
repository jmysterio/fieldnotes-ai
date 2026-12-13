# XR Fieldbook (`fieldnotes-ai`)

Trips, images and stories worth keeping. A private trip, photo and story journal with a small AI storytelling step.

- Why: [PHILOSOPHY.md](PHILOSOPHY.md)
- Where we are: [docs/learning/STATUS.md](docs/learning/STATUS.md)
- How it fits together: [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)

Built so far: owner login, trips with ordered stops, a route link and a shot list per stop, destinations with sources and a private flag, a "Download my data" export (bottom of the Trips page; a readable JSON file, private places left out), and a database backup. Next target: April 1, 2027 (see STATUS).

## Phone access (Tailscale)

The iPhone reaches the app over Tailscale at `https://<laptop>.<tailnet>.ts.net:8443`, on Wi-Fi or cell data. Only devices signed in to your tailnet can open it.

- **One-time setup (done 2026-12-12):** `tailscale serve --bg --https=8443 http://127.0.0.1:3000`. Check it with `tailscale serve status`. The 443 entry belongs to another app; leave it alone.
- **Run:** `npm run build`, then `npm run start:tailnet`. The app listens on the laptop only, so the home Wi-Fi can't reach it directly.
- **Fallback:** `npm run start:lan` serves the same build on the home Wi-Fi at `http://<laptop Wi-Fi IP>:3000`.
- **Tell it's broken:** the page doesn't load on the phone. Check that Tailscale is connected on both devices, `tailscale serve status` still lists 8443, and `npm run start:tailnet` is running.
- **Roll back:** `tailscale serve --https=8443 off`, then use `start:lan`.

## Backups

`npm run db:backup` saves one copy of the database to `Documents\Input Data\XRFieldbook\backups\` as `fieldbook-<date>_<time>.dump` and keeps the newest 14. It writes a `.tmp` file, checks that it reads back, and only then renames it, so a failed run leaves nothing half-written. Override the folder with `BACKUP_DIR` and the Postgres tools folder with `PG_BIN` (default `C:\Program Files\PostgreSQL\18\bin`).

**Check it works:** `npm run db:restore-drill` makes a backup, restores it into the test database, prints each table's row count next to the live count, and then empties the test tables. It ends with `Restore drill passed.` or exits with an error. The drill also makes the test database's tables match the live ones, so on a branch with a new migration, run `npm run db:migrate:test` afterward.

**Tell it's broken:** the newest file in the backups folder is more than a day old, or the scheduled task's "Last Run Result" in Task Scheduler is not `0x0`.

**Restore the real database** (only after data loss):
1. Stop the app.
2. Run `npm run db:backup` so the current state is kept too, even if it's damaged.
3. In PowerShell, using the database name and user from `DATABASE_URL` (it asks for the database password):
   ```powershell
   & "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" --clean --if-exists --no-owner -h localhost -U <user> -d <database> "<path to the .dump file>"
   ```
4. Start the app and check that your trips are there.
