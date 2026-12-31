# XR Fieldbook (`fieldnotes-ai`)

Trips, images and stories worth keeping. A private trip, photo and story journal with a small AI storytelling step.

- Why: [PHILOSOPHY.md](PHILOSOPHY.md)
- Where we are: [docs/learning/STATUS.md](docs/learning/STATUS.md)
- How it fits together: [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)

Built so far: owner login, trips with ordered stops, a route link and a shot list per stop, destinations with sources and a private flag, a "Download my data" export (bottom of the Trips page; a readable JSON file, or a ZIP with photos, private places and route links left out; `docs/export-format.md`), photos per trip (small copies, no location data), a timeline of each trip, a content board with checklists, drafts for posts by copy and paste (no paid AI), a photo ZIP for a post, a route map that starts from a public place, trip status and ride reports, research per destination, a guard that refuses home words, and a database backup. Next target: April 1, 2027 (see STATUS).

## Phone access (Tailscale)

The iPhone reaches the app over Tailscale at `https://<laptop>.<tailnet>.ts.net:8443`, on Wi-Fi or cell data. Only devices signed in to your tailnet can open it.

- **One-time setup (done 2026-12-12):** `tailscale serve --bg --https=8443 http://127.0.0.1:3000`. Check it with `tailscale serve status`. The 443 entry belongs to another app; leave it alone.
- **Run:** the live app runs from its own folder (`%USERPROFILE%\Apps\fieldnotes-ai-live`) and is updated only by `/deploy` (`scripts/deploy.ps1`, see DEVOPS.md). It listens on the laptop only (127.0.0.1:3000), so the home Wi-Fi can't reach it directly. It starts with Windows, with no window to close. Start it by hand with `Start-ScheduledTask -TaskName 'XR Fieldbook app'`.
- **Checking a release branch on the phone:** `npm run build`, then `npm run start:check` in the repo folder, and open `https://<laptop>.<tailnet>.ts.net:10000`. One-time setup (done 2026-12-13): `tailscale serve --bg --https=10000 http://127.0.0.1:3001`.
- **Fallback:** `npm run start:lan` serves the same build on the home Wi-Fi at `http://<laptop Wi-Fi IP>:3000`.
- **Tell it's broken:** the page doesn't load on the phone. Check that Tailscale is connected on both devices, `tailscale serve status` still lists 8443, and the task "XR Fieldbook app" is running (`<live folder>\.deploy\app.log` has its output). Steps: `docs/recovery.md`.
- **Roll back:** `powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1 -Rollback` for a bad deploy. To drop Tailscale: `tailscale serve --https=8443 off` (and `--https=10000 off`), then use `start:lan`.

## Route map

The Map panel on a trip needs two settings in the environment file of each folder (dev and live). Without them it shows a plain list of stops.

- `GOOGLE_MAPS_EMBED_KEY`: a key from Google Cloud that is allowed to use only the **Maps Embed API**. Google lists that API as [free, with no limits](https://developers.google.com/maps/documentation/embed/usage-and-billing), but [wants billing turned on](https://developers.google.com/maps/documentation/embed/get-api-key) for the project. Limit the key to the app's own web address too, because a browser can always see it.
- `MAP_PROXY_START`: the public place routes start from. Never home. It's sent to Google with the public stops when you press "Show the map".

## Backups

Each folder backs up the database its `.env` points at: run it in the live folder (`%USERPROFILE%\Apps\fieldnotes-ai-live`) for the real data. In the repo folder it backs up the dev database into its own folder, `backups-fieldbook_dev\`, so dev backups never push live ones out. `/deploy` takes one before every deploy.

`npm run db:backup` saves one copy of the database to `Documents\Input Data\XRFieldbook\backups\` as `fieldbook-<date>_<time>.dump` and keeps the newest 14 (change it with `BACKUP_KEEP`). It writes a `.tmp` file, checks that it reads back, and only then renames it, so a failed run leaves nothing half-written. Override the folder with `BACKUP_DIR` (a full path, one per database, never inside the app; later this can be a home-lab drive) and the Postgres tools folder with `PG_BIN` (default `C:\Program Files\PostgreSQL\18\bin`).

**Check it works:** `npm run db:restore-drill` makes a backup, restores it into the test database, prints each table's row count next to the live count, and then empties the test tables. It ends with `Restore drill passed.` or exits with an error. The drill also makes the test database's tables match the live ones, so on a branch with a new migration, run `npm run db:migrate:test` afterward.

**Tell it's broken:** the Trips page says "No backup found" or that the last one is over two days old. Or the newest file in the backups folder is more than a day old, or the scheduled task's "Last Run Result" in Task Scheduler is not `0x0`.

**Restore the real database** (only after data loss), in the live folder:
1. Stop the app.
2. `npm run db:restore` lists the backups. `npm run db:restore -- <file name>` restores one. It backs up what's there first, asks you to type the database's name, and changes everything or nothing. At the end it prints the command that undoes it.
3. `npm run db:migrate`, then `npm run photos:check`. Photo files aren't in backups.
4. Start the app and check that your trips are there.

If step 2 can't back up a badly damaged database, restore by hand (it asks for the database password):
```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" --clean --if-exists --no-owner -h localhost -U <user> -d <database> "<path to the .dump file>"
```
