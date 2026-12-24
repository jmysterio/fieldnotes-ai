# Build state

Where the master plan (`docs/plans/master-plan.md`) stands. Read this first, build only the next unfinished phase, and update it before stopping. `docs/learning/STATUS.md` keeps the older history.

**Next step:** Phase 4 (AI content drafts), on `feature/phase-4-drafts`. Free copy and paste is the default; the paid API stays off.

| Phase | State |
|---|---|
| 0. Foundation, privacy, trip fields | Done. Merged into `main` ([PR 32](https://github.com/jmysterio/fieldnotes-ai/pull/32), [PR 33](https://github.com/jmysterio/fieldnotes-ai/pull/33)), not deployed |
| 1. Photos | Built and tested on dev. [PR 34](https://github.com/jmysterio/fieldnotes-ai/pull/34) into `release/2026-12-23b`, waiting for the owner |
| 2. Timeline | Built and tested on dev. [PR 35](https://github.com/jmysterio/fieldnotes-ai/pull/35), after PR 34 |
| 3. Board | Built and tested on dev, on top of Phase 2. Its pull request comes after PR 35 |
| 4. AI drafts · 5. Exports · 6. Backups · 7. Route map | Not started |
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

## Known issues and risks
- Text typed in Trip details is lost if another button on the trip page is pressed before "Save trip". It was like this before the master plan. Not fixed.
- Photos aren't in "Download my data" yet. That's Phase 5.
- The nightly backup covers the photo records, not the picture files. The owner's originals are the backup.
- With no `HOME_REDACTION_TERMS` set, the guard still checks private place names but knows no home words. The owner sets it, words separated by semicolons, in the live folder too.
- The guard matches whole words. A private place with an everyday name ("Home", "Falls") stops every route link and download that uses the word. Give it a more specific name.
- It can't see inside a shortened map link, or spot coordinates.
- `.env.example` still needs `HOME_REDACTION_TERMS=` and `PHOTO_DATA_DIR=` lines. Claude's file rules block `.env.*`, so the owner adds them. Real values go in `.env`, in the dev folder and later the live folder.

## Where the plan and the repo differ
- "Validate ownership on every record": there is one owner and no owner column (ADR-0003). It means signed in, plus the child belongs to the parent named in the request.
- Ignoring `*.png` would hide the saved screenshot-test pictures, so `.gitignore` makes an exception for them.
- The plan's `processing_status` and path columns were left out: `docs/decisions.md` says why.
- Phase 6 is partly built: nightly backups and a restore drill exist.
- Phase 3 needs the calculated stage and the hand-picked one stored apart. `board_stage` is only the starting value.
- Agent Hub wants a story merged to `main` before it's built. The owner's plan and answers above are the go-ahead for these phases, so each phase's stories travel in its own pull request.
