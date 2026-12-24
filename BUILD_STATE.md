# Build state

Where the master plan (`docs/plans/master-plan.md`) stands. Read this first, build only the next unfinished phase, and update it before stopping. `docs/learning/STATUS.md` keeps the older history.

**Next step:** the owner checks the release on the iPhone and merges `release/2026-12-23b` into `main`, then `/deploy`.

| Phase | State |
|---|---|
| 0. Foundation, privacy, trip fields | Done. Merged into `main` ([PR 32](https://github.com/jmysterio/fieldnotes-ai/pull/32), [PR 33](https://github.com/jmysterio/fieldnotes-ai/pull/33)), not deployed |
| 1. Photos | Merged into `release/2026-12-23b` ([PR 34](https://github.com/jmysterio/fieldnotes-ai/pull/34)), not in `main` or live yet. |
| 2. Timeline | Merged into `release/2026-12-23b` ([PR 35](https://github.com/jmysterio/fieldnotes-ai/pull/35)), not in `main` or live yet. |
| 3. Board | Merged into `release/2026-12-23b` ([PR 36](https://github.com/jmysterio/fieldnotes-ai/pull/36)), not in `main` or live yet. |
| 4. AI drafts | Merged into `release/2026-12-23b` ([PR 37](https://github.com/jmysterio/fieldnotes-ai/pull/37)), not in `main` or live yet. |
| 5. Exports | Merged into `release/2026-12-23b` ([PR 38](https://github.com/jmysterio/fieldnotes-ai/pull/38)), not in `main` or live yet. |
| 6. Backups | Merged into `release/2026-12-23b` ([PR 39](https://github.com/jmysterio/fieldnotes-ai/pull/39)), not in `main` or live yet. |
| 7. Route map | Merged into `release/2026-12-23b` ([PR 40](https://github.com/jmysterio/fieldnotes-ai/pull/40)), not in `main` or live yet. Tested with a pretend Google; the real map needs the owner's key |
| 8. Later ideas | Not part of this build |

## Owner's answers (2026-12-24). These win over the plan
- **Checkpoints:** keep going to the next phase when things are safe, green and passing. One pull request per phase. Still stop for new spending or dependencies, anything destructive, the live database, and merging to `main`.
- **Photo GPS and raw EXIF:** not stored. Keep capture time and camera make and model only. The idea is in the backlog (`photo-location-data.feature`).
- **Photo folder:** the owner picked a folder on the laptop. Its path goes in `PHOTO_DATA_DIR` in the local environment file, never here. Small copies only, no originals, and temporary uploads stay out of it. Size limit: 20 GB, a setting (Claude's default).

## Phase 0
**Done:** trip status with Mark completed / Mark planned, first board stage, ride report, destination research, `settings` table (AI off), home guard on every save and on the download, route links out of the download.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and the browser tests all pass on Windows. Pictures of the trip and destination pages at 393 px were looked at. Not checked: a real iPhone.

**Migration:** `0004_trip_fields_settings.sql` is applied to `fieldbook_dev` and the test database only. It only adds things. Live gets it through `/deploy`, after the owner merges the release.

## Phase 1
**Done:** upload (JPEG and PNG, 25 MB and 100 megapixels at most), two small copies with no metadata, photo grid in the order taken, stop labels, clock fix, delete, a cover picture on the Trips page, storage use and limit, clear messages when the folder is unplugged, and `npm run photos:check` for after a crash.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, all on Windows with made-up photos. Not checked: a real iPhone, real camera files, a real external drive.

**Migration:** `0005_photos.sql` is applied to `fieldbook_dev` and the test database only. It only adds tables.

## Phase 2
**Done:** a timeline page for each trip (story, stops in order, notes, research, sources, photos by corrected time, "Between stops"), favorites, favorite as cover picture, and each visit's photos on the destination page.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, on Windows with made-up photos. Not checked: a real iPhone.

**Migration:** `0006_photo_favorite.sql` adds one column, off by default. Dev and test databases only.

## Phase 3
**Done:** a board at `/board` (Completed, Editing, Ready to post, Posted), a checklist for each completed trip, moving a card by hand without ticking anything, post links with a Share button, and the checklist in "Download my data". Export specs moved from `/specs` onto the board.

**Also fixed:** after two quick saves on any page, the second could be saved but not shown until a refresh.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, on Windows. Not checked: a real iPhone, including its share sheet.

**Migration:** `0007_board.sql` adds `trip_workflow` and `checklist_items`. Dev and test databases only.

## Phase 4
**Done:** a drafts page for each of a trip's seven posts: see and copy the prompt, paste the answer back, warnings about facts that aren't in the notes, the owner's version kept apart from the AI's, drafts in "Download my data". The paid API is written but off.

**The paid API stays off** until the owner sets `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `AI_PRICE_IN_PER_MTOK`, `AI_PRICE_OUT_PER_MTOK` and `AI_MONTHLY_CAP_USD`, then presses "Turn AI on". Set a cap with the AI service too. No real call has ever been made.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, on Windows, with a stand-in for the AI. Not checked: a real AI's answers, a real iPhone.

**Migration:** `0008_ai_drafts.sql` adds `ai_drafts`, `ai_draft_edits` and `ai_usage`. Dev and test databases only.

## Phase 5
**Done:** "Copy saved text" on each draft, a page to pick a trip's photos and download them as a ZIP named by stop, photo details and a version number in "Download my data", "Data and photos" as a ZIP, and the layout written down in `docs/export-format.md`. A private stop with photos can't be removed until they're deleted or relabelled, because they'd stop being private.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, on Windows with made-up photos. The ZIPs were opened and their pictures checked for camera data. Not checked: a real iPhone opening a ZIP.

**Migration:** none.

## Phase 6
**Done:** `npm run db:restore` (backs up first, asks for the database's name, all or nothing, refuses while the app runs), `BACKUP_KEEP`, `BACKUP_DIR` refused inside the app, and the last backup's time on the Trips page. Nightly backups and the restore drill existed already; the drill now uses the same restore code.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, browser tests, and the restore drill, on Windows. Restores ran against the test database only. GitHub skips the restore tests, because it has no matching Postgres programs. Not checked: restoring the live database, a network or external drive.

**Migration:** none.

## Phase 7
**Done:** a Map panel on the trip page. It lists the public stops, and shows Google's map only when asked. It starts from `MAP_PROXY_START`, leaves private stops out at the database, and checks the finished address for home and private names.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and browser tests at desktop and 393 px, on Windows, with a pretend Google. Not checked: a real Google map (no key yet), a real iPhone.

**Migration:** none.

## Known issues and risks
- The map sends a stop's coordinates when it has them. Google's page lists names, addresses and place IDs for stops in the middle, but doesn't mention coordinates, so check that first with a real key.
- `docs/style-guide.md` is Claude's starter, not the owner's voice yet.
- The hashtag and caption limits in `src/lib/drafts/pieces.ts` aren't all from official pages. They only cause warnings.
- Text typed in Trip details is lost if another button on the trip page is pressed before "Save trip". It was like this before the master plan. Not fixed.
- A photo labelled "Between stops" goes into downloads, wherever it was taken. The app can't see what's in a picture.
- The nightly backup covers the photo records, not the picture files. The owner's originals are the backup.
- With no `HOME_REDACTION_TERMS` set, the guard still checks private place names but knows no home words. The owner sets it, words separated by semicolons, in the live folder too.
- The guard matches whole words. A private place with an everyday name ("Home", "Falls") stops every route link and download that uses the word. Give it a more specific name.
- It can't see inside a shortened map link, or spot coordinates.
- `.env.example` still needs the names in section 11 of the plan, plus `BACKUP_DIR=` and `BACKUP_KEEP=`. Claude's file rules block `.env.*`, so the owner adds them. Real values go in `.env`, in the dev folder and later the live folder.

## Where the plan and the repo differ
- "Validate ownership on every record": there is one owner and no owner column (ADR-0003). It means signed in, plus the child belongs to the parent named in the request.
- Ignoring `*.png` would hide the saved screenshot-test pictures, so `.gitignore` makes an exception for them.
- The plan's `processing_status` and path columns were left out: `docs/decisions.md` says why.
- Phase 3 needs the calculated stage and the hand-picked one stored apart. `board_stage` is only the starting value.
- Agent Hub wants a story merged to `main` before it's built. The owner's plan and answers above are the go-ahead for these phases, so each phase's stories travel in its own pull request.
