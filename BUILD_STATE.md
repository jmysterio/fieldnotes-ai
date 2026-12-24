# Build state

Where the master plan (`docs/plans/master-plan.md`) stands. Read this first, build only the next unfinished phase, and update it before stopping. `docs/learning/STATUS.md` keeps the older history.

**Next step:** Phase 1 (photos), on `feature/phase-1-photos`, once Phase 0's checks are green.

| Phase | State |
|---|---|
| 0. Foundation, privacy, trip fields | Built and tested on dev. [PR 32](https://github.com/jmysterio/fieldnotes-ai/pull/32) into `release/2026-12-15`, waiting for the owner to merge |
| 1. Photos | Next |
| 2. Timeline · 3. Board · 4. AI drafts · 5. Exports · 6. Backups · 7. Route map | Not started |
| 8. Later ideas | Not part of this build |

## Owner's answers (2026-12-24). These win over the plan
- **Checkpoints:** keep going to the next phase when things are safe, green and passing. One pull request per phase. Still stop for new spending or dependencies, anything destructive, the live database, and merging to `main`.
- **Photo GPS and raw EXIF:** not stored. Keep capture time and camera make and model only. The idea is in the backlog (`photo-location-data.feature`).
- **Photo folder:** the owner picked a folder on the laptop. Its path goes in `PHOTO_DATA_DIR` in the local environment file, never here. Small copies only, no originals, and temporary uploads stay out of it. Size limit: 20 GB, a setting (Claude's default).

## Phase 0
**Done:** trip status with Mark completed / Mark planned, first board stage, ride report, destination research, `settings` table (AI off), home guard on every save and on the download, route links out of the download.

**Tests run on 2026-12-23:** type check, lint, build, unit and integration tests, and the browser tests all pass on Windows. Pictures of the trip and destination pages at 393 px were looked at. Not checked: a real iPhone.

**Migration:** `0004_trip_fields_settings.sql` is applied to `fieldbook_dev` and the test database only. It only adds things. Live gets it through `/deploy`, after the owner merges the release.

## Known issues and risks
- With no `HOME_REDACTION_TERMS` set, the guard still checks private place names but knows no home words. The owner sets it, words separated by semicolons, in the live folder too.
- The guard matches whole words. A private place with an everyday name ("Home", "Falls") stops every route link and download that uses the word. Give it a more specific name.
- It can't see inside a shortened map link, or spot coordinates.
- `.env.example` still needs `HOME_REDACTION_TERMS=` and `PHOTO_DATA_DIR=` lines. Claude's file rules block `.env.*`, so the owner adds them. Real values go in `.env`, in the dev folder and later the live folder.

## Where the plan and the repo differ
- "Validate ownership on every record": there is one owner and no owner column (ADR-0003). It means signed in, plus the child belongs to the parent named in the request.
- Ignoring `*.png` would hide the saved screenshot-test pictures. Phase 1 ignores photos without catching `tests/`.
- Phase 6 is partly built: nightly backups and a restore drill exist.
- Phase 3 needs the calculated stage and the hand-picked one stored apart. `board_stage` is only the starting value.
- Agent Hub wants a story merged to `main` before it's built. The owner's plan and answers above are the go-ahead for these phases, so each phase's stories travel in its own pull request.
