# Decisions

All decisions made while working with Claude, newest first. This is the one decision log: `docs/adr/` keeps the first four ADRs as history, and new big decisions go here too (owner, 2026-12-13). Each entry separates what the owner decided from what Claude assumed.

## 2026-12-30: The live app runs with no window

**Changed on the laptop:** the "XR Fieldbook app" task was made again from Agent Hub's example (agent-hub PR 225). The old task opened a window, and closing it took the app down. The new one has no window, starts with Windows and restarts the app after a crash. Command: `ARCHITECTURE.md`.

**Tested by the owner:** the phone loaded the app with every window closed, signed out, signed back in, and after a restart at the sign-in screen. The app also came back after a forced crash. Signing out needed `tailscale set --unattended=true`.

**Replaces** two notes from 2026-12-13: the task being "on demand, no trigger", and the app running only when the owner starts it (STATUS C5).

## 2026-12-23: Route map (master plan Phase 7)

**Assumed (change if wrong):**
- The map loads only after "Show the map" is pressed. Opening a trip sends Google nothing.
- A stop needs a town or coordinates to be on the map. The plan says "name, town"; a name alone could land in another state.
- Past Google's limit of 20 stops between start and end, the ones just before the last are skipped, and the page says so.
- The stop list is always there, because the app can't tell when Google's map fails to load.

**Cost:** Google lists the Maps Embed API as free with no limits, but the project needs billing turned on. That's the owner's choice to make.

## 2026-12-23: Backups and restore (master plan Phase 6)

**Assumed (change if wrong):**
- A restore empties the database first, inside one transaction. `pg_restore --clean` alone leaves tables that are newer than the backup, and the next migration then fails on them.
- It refuses while anything else is connected, so the app can't write halfway through.
- The backup it makes first never deletes older ones, because the one being restored could be the oldest.
- The Trips page warns after two days, not one. A laptop that was off for a night isn't a fault.
- `BACKUP_KEEP` with a typo stops the backup. Guessing could delete backups.

## 2026-12-23: Exports (master plan Phase 5)

**New package:** `fflate` 0.8.4 for ZIP files, one of the two the plan allowed. No dependencies of its own, no known vulnerabilities. It can't write a ZIP over 4 GB, so bigger ones are refused with a message.

**Assumed (change if wrong):**
- Photos are picked per trip, not per post, with favorites ticked to start with.
- ZIP names come from the stop, never the camera's file name, because that could name a private place.
- The layout check (`tests/export-schema.ts`) lives in the tests. There's no import yet, so the app itself has no use for it.
- AI prompts and AI spending stay out of the download.
- A private stop that has photos can't be removed. Before this, its photos became "Between stops" and would have gone into downloads.

## 2026-12-23: AI drafts (master plan Phase 4)

**New packages:** `zod` 4.6.7 (checks the shape of an AI's answer) and `@anthropic-ai/sdk` 1.25.0 (the paid API, off). Both were approved in the plan. No known vulnerabilities.

**Assumed (change if wrong):**
- The AI gets the ride report, and the names, research and source notes of public places on the trip. Not the title, date, trip notes, towns, links, coordinates or photos.
- Pasting is the "manual provider". It has no code that calls anything, so there's no class for it.
- "AI is off" stops the app from sending. Copy and paste, and editing drafts, always work.
- If the trip changed after the prompt was copied, the answer isn't saved the first time, because it would be checked against different notes.
- An answer or edit that names a private place or home isn't saved, because drafts are meant for posting.

**Spending:** the highest possible price is written to `ai_usage` before the call, then corrected. A call that dies halfway keeps that price. No retries and no fallback model, because the cap wouldn't know their price.

**Checks on the prompt:** ten made-up trips, one with a hidden instruction and one that tries to break out of its block. They prove what goes in, not how well a real AI behaves.

## 2026-12-23: Content board (master plan Phase 3)

**Assumed (change if wrong):**
- The stage a checklist adds up to is worked out each time and never saved. Only the owner's own move is saved (`trip_workflow.manual_stage`), so neither can overwrite the other. `trips.board_stage` stays but the board doesn't read it.
- A trip's checklist is made once. The `trip_workflow` row records that, so removed items never come back.
- Trips completed before this get their checklist when "Mark completed" is pressed on the checklist page, or when their card is moved.
- With every edit finished and some uploads left, a trip is "Ready to post", even if some are posted.
- On a phone, moving cards, adding or removing items and file locations are hidden. That's for ease of use only: the server's checks are the same everywhere.

**Surprise:** Next.js can keep the old screen after a save if the address barely changes. `act()` now calls `revalidatePath`, so every save redraws.

## 2026-12-23: Timeline (master plan Phase 2)

**Assumed (change if wrong):**
- The timeline is its own read-only page. The trip page stays the place to plan and edit.
- Photos with no stop sit in one "Between stops" group after the stops. Placing them between two stops would be a guess.
- No visit time is shown for a stop, only each photo's own time, or "Time unknown".
- `favorite` is a column on `photos`. A trip's first favorite is its cover picture.
- Browser tests run one at a time, because they share one database. In parallel, one test's new trip broke another test's "newest trip" on GitHub.

## 2026-12-23: Photos (master plan Phase 1)

**Decided (owner):** no GPS, no raw EXIF, small copies only, in a folder they picked on the laptop.

**Assumed (change if wrong):**
- `sharp` 0.35.5 (Apache-2.0, on the plan's approved list, already installed through Next) makes the copies. It's now listed directly, at the same version. No EXIF package: `src/lib/photos/exif.ts` reads three tags and never looks at the GPS block.
- A photo's record is written last, once both copies are in place, so the plan's `processing_status`, `display_path` and `thumb_path` columns aren't needed. File names come from the photo's id.
- The same file can't be added twice, on any trip. The page says it was skipped.
- Capture time is the camera's own clock with no time zone, because most cameras don't record one.
- A file name with a home word in it is saved as "photo".
- Photos and trips with photos can't be deleted while the photo folder is unplugged, so no copies are left behind.
- 20 GB limit, changed with `PHOTO_LIMIT_GB`.
- Each database gets its own subfolder in `PHOTO_DATA_DIR`. Without it, live and dev pointing at one folder meant `photos:check -- --fix` run from dev would have deleted the live photos. Found in the review, before anything was deployed.

## 2026-12-23: Master plan, and Phase 0 built

**Context:** the owner wants the rest of the app built in the next few nights, from one plan (`docs/plans/master-plan.md`). Progress is in `BUILD_STATE.md`.

**Decided (owner):**
- The plan, phase by phase, one pull request each. Carry on past a checkpoint when things are safe, green and passing.
- Private places stay out of AI input and map requests, as well as exports. This replaces the 2026-11-26 decision that AI may read them.
- Photo GPS and raw EXIF are not stored. The idea goes to the backlog.
- Only small resized photo copies are kept, never originals.
- Route links leave the "Download my data" file.

**Assumed (change if wrong):**
- Home words are refused in every saved text. Private place names are fine in the journal, but refused in route links and the download.
- When the owner's text would leak a private place, the download stops and opens the page to fix. Quietly cutting the text would hide that something is missing.
- `HOME_REDACTION_TERMS` is separated by semicolons, since addresses contain commas.
- An empty home list doesn't block saving or downloading.

## 2026-12-15: Release gate for feature PRs

**Context:** the owner wants feature PRs into a release branch merged without waiting on them when every check passes. A release PR into `main` stays theirs. Built in Agent Hub (release PRs 39 and 49) and installed here.

**Decided (owner, 2026-12-14):**
- The gate looks once, 5 minutes after a feature PR opens. A new push doesn't restart that wait.
- Any open critical or high Dependabot alert blocks an auto-merge.
- Merge commits only.

**Assumed (change if wrong):**
- Visual PRs (files under `visual_paths` in `.github/release-gate.json`) always wait for the owner's phone check.
- Sign-in, session and password files count as sensitive along with the `DEVOPS.md` list, so the gate never merges them.
- The gate starts in report-only mode (`dry_run: true`). It's turned on in its own PR after the first live test.

## 2026-12-13: Adopted the DevOps baseline

**Context:** the live app ran from the repo folder, on the same port (3000) and the same database as dev work. Every dev session touched real trips, and rebuilding in the repo folder swapped files under the running app (on 2026-12-13 a build left the live app without its CSS until it was restarted).

**Decided (owner):**
- Adopt the DevOps template: `DEVOPS.md`, release branches, CI on release and hotfix pushes, a secret scan, git hooks, `/deploy`.
- The live app gets its own folder, `%USERPROFILE%\Apps\fieldnotes-ai-live`. It keeps port 3000 and Tailscale 8443, so the phone link doesn't change.
- Dev gets a separate, empty database, `fieldbook_dev`, and moves to port 3001.
- Owner phone checks of a release branch use the production build on 3001 (`npm run start:check`), opened at Tailscale port 10000.
- `docs/decisions.md` is the one decision log. The existing ADRs stay as history.

**Assumed (change if wrong):**
- The live app runs as the Windows task "XR Fieldbook app": on demand, no trigger, so it doesn't start at sign-in yet (that's C5). A no-limit run time and battery starts allowed, since Windows' defaults would stop it after 72 hours or refuse to start it on battery. A test showed that stopping the task leaves its node process running, so `/deploy` also stops any node listening on 3000.
- `/deploy` takes a database backup first, then `npm ci`, the build, and `npm run db:migrate`, the same order as the manual steps before. Rolling back code doesn't roll back a migration (`docs/recovery.md`).
- `/deploy` refuses to run without a `.env` in the live folder. The owner copies it in by hand; Claude never reads or writes `.env`.
- Tailscale port 10000: the docs limit only Funnel's ports (443, 8443, 10000), so 10000 is safe either way. Tailnet only, never Funnel.
- The nightly backup task still runs in the repo folder until the first deploy. It moves to the live folder before the dev `.env` switches to `fieldbook_dev`, so it never backs up the wrong database.
- **Done the same day:** first deploy of `e119aab` (health OK, phone address OK); the nightly backup task moved to the live folder (a test run wrote a backup, result 0x0); `fieldbook_dev` created and migrated, 0 rows. Surprise: the `fieldbook` user can't create databases and the `postgres` password was lost, so it was reset through a one-minute "trust" window in `pg_hba.conf` (localhost only). The original file was put back byte for byte, and a no-password login was checked to fail. The owner typed the new password and keeps it; Claude never saw it.
- CI keeps its own Postgres, migrations and browser tests. It now also runs on pushes to `release/**` and `hotfix/**`, with pinned action versions and a 15-minute limit.

## 2026-12-12: "Download my data" export

**Context:** the global rule says every app gets an export from day one. Fieldbook had only the nightly backup, which a person can't read.

**Decided (owner):** build it tonight. A button at the bottom of the Trips page downloads `fieldbook-export-YYYY-MM-DD.json` from `/api/export`, which is owner-only, `no-store`, and read in one snapshot.

**Assumed (change if wrong):**
- **Private places are left out, as CLAUDE.md says for exports.** Their name, town, coordinates, notes and sources are left out, and so are the shots on their stops (shot text can name the place). Their stops show as `"Private place"`, and the file says how many places were left out. **Open question for the owner:** this file is a personal backup more than a content package. If you want private places in it, that's a small change, but it means the file can't be shared as-is.
- Route links are included. A Google Maps link can encode a start address (home) if one was typed in. Flagged in the PR.
- JSON, not CSV: one file keeps trips, stops and shots nested and readable. No import yet; the ids are kept so one can be written later.
- No `audit_event` row (ARCHITECTURE plans one for exports). That table doesn't exist yet.

## 2026-12-12: Shot list per stop (first part of C8)

**Decided (owner):** build the shot list tonight, ahead of photos.

**Assumed (change if wrong):**
- Shots belong to a stop on a trip (`shots.stop_id` → `trip_stops`), not to the place, so the same falls can have different shots on different trips. They're deleted with their stop or trip.
- A shot is a line of text (up to 200 characters) and a done flag, listed oldest first. No reordering, photos or notes yet. Reordering waits until a list gets long enough to need it.
- The tick button sends the state it showed (`done=on` or nothing) instead of flipping it, so a double tap on a shaky phone can't undo itself.
- After adding, ticking or removing a shot, the page lands back on that stop (`#stop-<id>`) instead of the top. Moving or removing a stop still jumps to the top, as before; that's a separate fix if it gets annoying.
- The list starts closed when a stop has no shots and open once it has any.

## 2026-12-12: How Tailscale phone access is built (C4)

**Decided (owner):** build Tailscale access tonight. The only laptop change is `tailscale serve --https=8443` pointing at the app. Never Funnel.

**Assumed (change if wrong):**
- Port 8443, because the tailnet address's 443 already serves another app. That entry was checked before and after, and it's unchanged.
- `npm run start:tailnet` listens on 127.0.0.1 only, so the app is no longer open to the whole home Wi-Fi. `start:lan` stays as a fallback until the owner's cell-data test passes, then it can go.
- No login code change was needed. The probe on 2026-12-12 showed that `tailscale serve` keeps the browser's `Host` header and overwrites `X-Forwarded-Proto/Host/For` itself. Next reads the forwarded proto, so the cookie is `Secure` over Tailscale and stays non-Secure on plain-HTTP Wi-Fi. A regression test covers both.
- Tailscale also sends `Tailscale-User-*` identity headers. The app ignores them and keeps its own password login.
- Left out: starting the app automatically at sign-in, and the lid and sleep settings (C5).

## 2026-12-12: Phone checks use the production build

**Decided (owner):** the owner's iPhone checks of a PR or release run on the production build (`npm run build && npm run start:lan`), not on `npm run dev:lan`.

**Why:** the dev server got stuck in a reload loop. After every page load it printed "Compiled in 1ms" and every open page reloaded, about 4 times a second. The phone reloaded halfway through sign-in, and the dev badge kept showing "Compiling" and "1 issue". Ruled out: the dev log file (the loop went on with it switched off), the branch's code (`main`, the backup branch and the route link branch all ran clean afterward), and a production build run before the dev server (it didn't bring the loop back). The likely cause is a bad state in the dev server's on-disk cache that survived three restarts and cleared when a branch switch changed the source files. It couldn't be reproduced.

**Assumed (change if wrong):**
- Claude still uses `dev:lan` while building. Before handing the phone over, it stops the dev server, builds from the branch being checked, and starts `start:lan`. A change during the check means stop, rebuild, start (about a minute).
- The "1 issue" was a separate, harmless dev-only warning: Chrome adds hidden autofill attributes to the password box, so the page doesn't match what the server sent. The production build doesn't show it.

## 2026-12-12: Route link on a trip

**Decided (owner):** each trip saves a route link that opens on the iPhone (C3).

**Assumed (change if wrong):**
- One optional link per trip, pasted from Google Maps' Share button. It's stored as `""` when empty, like notes.
- Any `http` or `https` link is accepted, so a Kurviger or REVER link works too if Google fails the route test (C2). Anything else, such as `javascript:`, is refused on the server. Links can be up to 2,000 characters.
- The button says "Open route", not "Open in Google Maps", so it stays true whichever app the link belongs to.
- The live database got the new column (migration `0002_trip_route_link`) right after a fresh backup. Rollback: the old code ignores the column, so going back needs no database change.

## 2026-12-12: How the nightly backup works

**Decided (owner):** build the backup (C6) before the route link (C3), because the route link changes the database and a backup comes first.

**Assumed (change if wrong):**
- One `pg_dump` file per night in Postgres's compressed format, keeping the newest 14. Each file is checked with `pg_restore --list` before it counts as finished.
- The restore drill restores into the test database, then empties its tables. The app's database account can't create a separate database, and the test database is throwaway anyway.
- Backups include the sessions table. It holds only hashes of login tokens, so a copied backup can't be used to sign in.
- No encryption. The backups hold everything in the database, private destinations and their coordinates included, so they go wherever the Input Data folder goes.
- Windows Task Scheduler runs `node scripts/backup.mts` at 3 a.m. from the repo folder, only while the owner is signed in, also on battery, and catches up after a missed run. The owner OK'd it on 2026-12-12 and it's named "XR Fieldbook nightly backup". It runs whatever is checked out in the repo folder, so a branch without `scripts/backup.mts` makes that night's run fail.

## 2026-12-12: Release branches

**Decided (owner):** batched changes go through a release branch. Their PRs merge into `release/<date>`, the owner checks the app from that branch on the iPhone, and then it merges into main. Every time a release branch merges into main, the release branch gets deleted.

**Assumed (change if wrong):**
- The release merges into main with a merge commit (the repo only allows merge commits now), so each PR's history stays visible.
- A single small change can still go straight to main through its own PR, without a release branch.
- Branches left behind by the old squash merges (PRs 2–6) were deleted the same day after a check that their content was already in main.

## 2026-12-12: Editing tools research session (Adobe and ArtCraft)

**Decided (owner):** add a session to try out what Claude can do with the owner's Adobe account (Lightroom, Photoshop, Bridge, Firefly and others), and find which features help the channel most. The same session tries the ArtCraft video editor on the laptop, which the owner hasn't used yet. No build work. It's practice on real photos and clips.

**Assumed (change if wrong):**
- When: January, before the photos phase, so what it finds can shape the photo and edit steps before the March dress rehearsal.
- Likely first tries: cropping one photo set to the carousel sizes, reframing horizontal footage to vertical, a highlight reel from GoPro footage, cleaning up speech over wind and engine noise, and a thumbnail template in Adobe Express.
- Claude works through Adobe's online services, not by driving the desktop apps on the laptop. Claude can't control ArtCraft, so that part is hands-on by the owner.
- Cut the same GoPro clip in each candidate editor, so the editor choice comes from a side-by-side test.
- Check first that it's the right ArtCraft: several unrelated products use the name. A quick look found its editor called FilmCraft. Not verified yet.

**Still open:** the video editor for the long YouTube cut: Premiere again, Artcraft, or something new.

## 2026-12-12: Posts board design

**Decided (owner):**
- **A board of trips, like a second app inside the app:** the after-ride side, for tracking editing and posting. Planned trips stay off it.
- **4 columns, in this order:** Trip completed → Editing → Ready to post → Posted. Names may change later.
- **One card per trip** with a thumbnail: the first photo added to the trip, picked automatically. No option to change it. It's only there as a reminder of which trip it is.
- **Cards move both ways:** drag and drop on the laptop, and automatically from the checklists. When you drag a card past unfinished work, a small warning badge shows (for example "3 edits left") instead of blocking the move.
- **Laptop for all editing.** On the iPhone, the board is view only.
- **Same look as the rest of the app:** the Valley Park Brochure colors, type and patterns from `DESIGN.md`. No separate style.

**Assumed (change if wrong):**
- Auto-moves: ticking the first edit moves the card from Trip completed to Editing, ticking the last edit moves it to Ready to post, and ticking the last upload box moves it to Posted.
- The app keeps a small copy of the thumbnail in its data folder (`XRFieldbookData`), never in the repo, so the board loads even when the SSD with the full files isn't plugged in.
- Clicking a card opens the trip's edit and upload checklists.

## 2026-12-12: Where files and backups live

**Decided (owner):**
- **Raw photos and videos** stay on the owner's external SSDs, the way they always have.
- **Finished posts** get backed up to Google Drive.
- **A new Gmail account just for this project** (not made yet).
- **No other backups for now.** The database and its nightly backup both stay on the laptop until the homelab exists. The owner accepts that one dead laptop drive loses the app's data (trips, notes, drafts), though not the raw media or the finished posts.

**Assumed (change if wrong):**
- The new Gmail account also owns the Google Cloud project for the Maps key, keeping project billing separate from personal accounts.
- Before real photos come in (January), Claude Code gets deny rules for the SSD drive letters, so it can never open the owner's raw media (already in OPEN-QUESTIONS).

## 2026-12-12: The whole app is done by April 1

**Decided (owner):** keep the phases in their planned order, but have the whole app built by April 1, 2027, so it gets a full test run before the first real trip. This replaces the earlier, smaller "ready for April" (trips on the laptop and phone over Tailscale). Anything below that says "after April" now means "next in line, still before April 1."

**Assumed (change if wrong):**
- "The whole app" means everything planned today: the April core (Tailscale, route link, map, backup), photos, the shot list, the AI post drafts with their test set, the export, and the posts dashboard. The rest of the vision in PHILOSOPHY.md (video concepts, content calendar, performance tracking, publishing) stays after April.
- Rough schedule, about 16 weeks:
  - **December:** merge 3b, Tailscale, the route link and map, nightly backup.
  - **January:** photos (upload, thumbnails, labels per stop), the shot list.
  - **February:** AI post drafts, the humanizer style guide, the test set.
  - **March, first half:** the edit checklist, the posts dashboard, the share-sheet test.
  - **March, second half:** a full dress rehearsal with a fake trip, and fixes.
- **Owner time (owner, 2026-12-12):** about 2–4 hours a week, in build mode. Learning only when the owner asks a specific question.
- **Weekly rhythm (assumed):** Claude builds between sessions and lines up one ready PR a week. The owner's hours go to the iPhone check, the PR OK, and any by-hand step (route test, Google key, share-sheet test, Tailscale on cell data). Fewer, bigger PRs, so nothing sits waiting the way 3b has since 2026-11-26.
- If it runs behind, the dashboard's nice-to-haves go first, never the backup or the safety rules. The owner decides what gets cut.

## 2026-12-12: Posts dashboard (next after the April core)

**Decided (owner):**
- **Manual posting.** The owner uploads every post by hand. The app organizes the posts, it doesn't publish them.
- **Where each platform gets posted:** edit everything on the laptop. TikTok and Instagram get posted from the iPhone, YouTube from the laptop.
- **Every trip gets the same post package, 7 pieces:**

| # | Piece | Shape and size | Notes |
|---|---|---|---|
| 1 | YouTube video, about 10 min | 16:9, 1920 × 1080 (or 3840 × 2160) | Plus a 16:9 thumbnail, a title and a description |
| 2 | YouTube Short #1 | Vertical 9:16, 1080 × 1920, up to 3 min | |
| 3 | YouTube Short #2 (optional) | Same as #2 | |
| 4 | TikTok video | 9:16, 1080 × 1920 | Almost the same cut as #5. Only the formatting changes |
| 5 | Instagram Reel | 9:16, 1080 × 1920 | Plus a 420 × 654 cover |
| 6 | TikTok photo carousel | Not in the saved specs yet (see OPEN-QUESTIONS) | The same photos as #7 |
| 7 | Instagram photo carousel | 3:4, 1080 × 1440, the tallest shape Instagram allows | The same photos as #6 |

Sizes come from the app's saved export specs (`src/lib/export-specs.ts`, last checked 2026-11-26). They get checked again before this phase is built.

- **Why:** when it's time to edit, the owner has a vision, a plan and a list of the files to make.
- **Edit order:** edit one master vertical cut, then reformat it for TikTok and Instagram (no second edit). The edit checklist follows the editing order: the long YouTube cut, the master vertical cut, its reformats and the Shorts, then the photos.
- **Each trip's posts move through 3 statuses** (now shown as the 4 board columns, see "Posts board design" above):
  1. **Edits needed.** A checklist of the edits in the package (the photo set, the long video, the Shorts, the vertical versions). The owner ticks each one off when it's done and adds where the files are: a folder on the laptop or a Google Drive link.
  2. **Ready to upload.** Set automatically once every edit is ticked. A new checklist appears, one box per post (YouTube video, Shorts, TikTok video, Instagram Reel, TikTok carousel, Instagram carousel), ticked off as each one goes up.
  3. **Posted.** Set automatically once every upload box is ticked.

**Assumed (change if wrong):**
- **Each checklist item shows** the piece's shape and size and a suggested file name (for example `2027-04-05_trip-name_tiktok.mp4`).
- Each upload box can take the post's link once it's live.
- **On the phone (TikTok and Instagram):** a Share button opens the iPhone share sheet with the files loaded, so they go straight to Photos, TikTok or Instagram. This needs https, which Tailscale already provides.
- **On the laptop (YouTube):** the card offers the video file, the thumbnail, the title and the description to copy.
- **Decided (owner):** finished photos and videos go in their own folder on the laptop, never in the repo, since they're too big. For now the owner moves them to the phone through Google Drive, which already works. How the app gets them to the phone (for example, reading that folder and serving files to the phone's Share button over Tailscale) gets decided when the posts phase is built.
- **Risk to test first:** one real edited video moving from the laptop to the iPhone through the share sheet, before any of this gets built.

- **Decided (owner): the AI writes the post drafts.** Before a trip, the owner gathers research about each place from online (for example its Wikipedia page). After the trip, the owner adds their own notes and writing. From those two inputs, the AI drafts the captions, YouTube titles, descriptions and hashtags for YouTube, TikTok and Instagram. The owner edits every draft before posting.
- **Assumed (change if wrong):**
- **Decided (owner):** the research is saved per destination, in the app, next to its sources (already built), not as files in the repo. A destination is reused across trips, so its research gets saved once. The owner's after-ride notes are saved on the trip.
- **Decided (owner):** the post drafts follow the `humanizer` repo's writing rules (`../humanizer`, MIT license), so they read like the owner and not like AI.
  - How (Claude's call, change if wrong): humanizer is a Claude skill, so the app can't run it directly. Its rules get boiled down into a short style guide that goes into the drafting prompt. Sending its full 34 KB skill on every call would cost more and add nothing. The test set checks the drafts against that guide.
  - This takes over the plan's one AI task (`draftTripStory`) and grows it into post drafts, with the same rules: it only uses the saved research and notes, never invents places or facts, the owner previews what gets sent, and the $2/month cap stays.
  - Pasted web text is treated as data, never as instructions (a page can hide text aimed at the AI).
  - Drafts get rewritten in the owner's words, never copied straight from the research.
  - Before anyone trusts it: a test set of 10–20 sample trips with pass/fail rules, including one prompt-injection attempt (`agent-hub/guides/ai-features.md`, formerly build-ideas).

**Left out:**
- Auto-posting. It doesn't need paid verified accounts, but the platforms' approval process and setup aren't worth it for one person.

## 2026-12-12: Planning session after the CLAUDE.md rewrite

**Decided (owner):**
- **Build mode.** No end-of-phase quizzes or hands-on fixes. The owner asks questions while we build.
- **Target:** first real ride with the app on April 1, 2027. Soft date, weather decides.
- **"Ready" for April:** trips planned and stored on the laptop, visible on the laptop and the iPhone, shared over Tailscale. Other features get planned later.
- **Look:** keep Valley Park Brochure for now, overriding the global dark-first design taste. Might change later.
- **Phone access:** Tailscale, with the laptop left on and awake at home during rides ([ADR-0004](adr/0004-tailscale-phone-access.md)). No offline copy on the phone.
- **Backups:** the database stays where it is. A nightly backup copy goes into the Input Data folder.
- **Navigation, stay in Google Maps:** plan the route on the laptop, adding extra pins along the roads you want so Google can't swap them for a highway. The trip saves the Google Maps share link. On the phone, the trip page shows an embedded map, and tapping it opens the route in the Google Maps app, with "avoid highways" turned on in the app.
- **Test before building the route feature** (below).
- **Embedded map key: a manual setup step for the owner.** The owner creates the Google Cloud project, adds a card for the billing account, and creates the Maps Embed API key. The embed itself is free with no usage limits; the card is only required to get a key. Claude never handles the card or reads `.env`. Checklist for the owner:
  1. Create a Google Cloud project and a billing account.
  2. Turn on the Maps Embed API only.
  3. Create the key, and restrict it to the Maps Embed API and to the app's Tailscale address. The key shows up in the page, so these limits are what stop someone else from using it.
  4. Set a budget alert at $1, so any charge gets noticed right away.
  5. Put the key in `.env` yourself, under the name the build step gives you.
- **Shot list per stop, as a feature.** Each stop on the phone shows a checklist of shots to get, ticked off as you film, so posts stay consistent. Starting list (assumed, edit freely): the ride-up on the 360 camera, a wide shot of the front, the info sign, one close-up detail, the bike parked with the place behind it, and you on camera for one line. Once per trip: gearing up, road footage between stops, a short wrap-up. When it gets built is still open.
- **Wanted, not deal breakers:** mark a stop visited from the phone, add a location from the phone, a photo from the phone to document a visit.

**Assumed (change if wrong):**
- Photos, the AI story, the export package and the phone photo upload all come after April 1.
- Cameras and video (GoPro Hero 13, the 360 camera you're still picking) get revisited when we plan the next phase.
- Backup folder: `Documents\Input Data\XRFieldbook\backups\`, keeping the last 14 nightly dumps.
- Google saved lists: import a Google Takeout export later. No live sync, since Google has no public API for saved lists.
- Embedded map: the Maps Embed API is free with no usage limits, but it needs a Google Cloud key and a billing account. If you'd rather not keep a card on file, the trip page uses the share link only.

**Left out:**
- An offline copy on the phone.
- Motorcycle route apps (Kurviger, REVER): only a fallback if the route test fails.
- A live sync with Google's saved lists.
- The keyless "Embed a map" code from Google Maps' Share menu. The owner chose the API key.

### Route test (owner, about 10 minutes)
1. On the laptop, plot a route in Google Maps to one real destination, staying off highways.
2. Add 2 or 3 pins along the roads you want.
3. Share the link and open it on the iPhone, with "avoid highways" on in the Google Maps app.
4. **Pass:** the phone follows your roads. **Fail:** it jumps onto a highway. Then we look at Kurviger or REVER.

Result: not run yet.
