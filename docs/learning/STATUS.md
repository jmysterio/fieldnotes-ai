# STATUS

**Now (2026-12-24):** all seven phases of the master plan are built and tested on the laptop, and wait on `release/2026-12-23b` for the owner's iPhone check. `BUILD_STATE.md` has the details and wins over the older list below. C7 to C10 are built but stay unticked until the owner has used them.
**Last verified commit:** release/2026-12-12b `cbfba60` (backup, route link, phone-check docs). *Evidence: CI green on PRs 11, 12 and 13; owner checked the production build on the iPhone on 2026-12-12.*
**App code:** login and sessions, trips with ordered stops, a route link and a shot list per stop, destinations with sources and a private flag, a "Download my data" export, the Valley Park Brochure look, export specs at `/specs`

## Next target: April 1, 2027 (owner, 2026-12-12)
Soft date, depends on the weather. **The whole app is built by then, phases in their planned order, so everything gets a test run before the first real trip** (owner, 2026-12-12). Schedule and what "whole app" covers: `docs/decisions.md`. C1–C7 are the April core, the first part.

- [x] C1. Owner checks the 3b PR on the iPhone, and it merges. *Merged as PR 7 on 2026-11-27; owner's iPhone check confirmed 2026-12-12.*
- [ ] C2. Owner runs the Google Maps route test (`docs/decisions.md`). Pass: the phone keeps the planned back roads.
- [x] C3. A trip saves a Google Maps route link, and tapping it on the iPhone opens the route in the Google Maps app. *Evidence: integration test in `tests/integration/trip-actions.test.ts`, e2e in `tests/e2e/trips.spec.ts`; owner tapped Open route on the iPhone and the route opened in Google Maps, 2026-12-12.*
- [ ] C4. The iPhone opens the app over Tailscale on cell data, off home Wi-Fi (ADR-0004). *Partial: `tailscale serve --https=8443` sends the tailnet address to the app on 127.0.0.1:3000 (`npm run start:tailnet`). On the laptop, through the ts.net address: sign-in works with a `Secure; HttpOnly; SameSite=strict` cookie, a cross-site post gets 403, and the Wi-Fi address refuses connections (2026-12-12). Waiting on the owner's iPhone test with Wi-Fi off.*
- [ ] C5. The laptop stays awake at home for a ride of a few hours (Windows sleep and lid settings checked).
  - Later (owner, 2026-12-13): a desktop shortcut that starts the "XR Fieldbook app" task and opens the live app (`http://127.0.0.1:3000`). Not a start at Windows sign-in: the owner wants the app running only when they choose. Until then, after a restart, run `Start-ScheduledTask -TaskName 'XR Fieldbook app'`.
- [x] C6. A nightly backup lands in Input Data, and one restore into a test database works. *Evidence: `npm run db:restore-drill` passed on 2026-12-12 (all 5 tables' row counts matched after restore). The Windows task "XR Fieldbook nightly backup" (3 a.m. daily) was created with the owner's OK; its first run, started from Task Scheduler on 2026-12-12 at 4:08 PM, finished with result 0 and wrote `fieldbook-2026-12-12_160845.dump`.*
- [ ] C7. The phone's trip page shows an embedded route map that opens Google Maps. Blocked until the owner finishes the manual Google key setup (`docs/decisions.md`).
- [ ] C8. Photos: upload, thumbnails, labels per stop. The shot list shows on each stop's phone page. *Shot list built 2026-12-12 (add, tick off, remove per stop on the trip page); photos still to come (January).*
- [ ] C9. AI post drafts from destination research and after-ride notes, following the humanizer style guide. The test set passes.
- [ ] C10. The edit checklist and posts dashboard move a trip from Edits needed to Ready to upload to Posted.
- [ ] C11. Full dress rehearsal with a fake trip, start to finish, on the laptop and the iPhone, before April 1.

## Milestone 0–1 (done 2026-11-24)
Architecture, ADR-0001/0002/0003, and the philosophy doc are merged. Quiz: 3 of 5 (see LEARNING-LOG). The owner chose PostgreSQL.

## Milestone 2: acceptance criteria
- [x] 1. Login page works. A wrong password shows an error, and the right one lands on home. *Evidence: Playwright `tests/e2e/login.spec.ts` passes locally.*
- [x] 2. `GET /api/me` returns 401 with no cookie, 401 with a fake cookie, 401 with an expired session, and 200 with a valid session. *Evidence: `tests/integration/auth-routes.test.ts`.*
- [x] 3. Logout deletes the session, and the old cookie then gets 401. *Same test file.*
- [x] 4. The database lives in the local PostgreSQL 18 service, not in the repo. `git status` is clean after test runs.
- [x] 5. CI is green on the PR. *Evidence: Actions runs for `7dd4f14` and `2345aac` both succeeded.*
- [x] 6. Manual: owner sets a password, runs a production build, and opens it from the iPhone on home Wi-Fi. *Evidence: owner signed in and out on the iPhone at http://192.168.0.45:3000 on 2026-11-24.*

Also covered by tests: only a hash of the session token is stored; cross-site login posts get 403; login locks after 5 wrong passwords.

## Known issues
- ~~PostgreSQL listening on all interfaces~~ Fixed 2026-11-24: `listen_addresses = 'localhost'`, and netstat shows only 127.0.0.1:5432 and [::1]:5432.
- ~~Home Wi-Fi set to Public, Node allowed on Public networks~~ Fixed 2026-11-24: the owner set "Jordan Wifi" to Private, and the Node.js inbound rules now allow Private only.
- CI runs on Linux only. Windows-specific risks (file locks, paths) get covered in M4, when there are files to test.

## Active assumptions
- Build mode (owner, 2026-12-12).
- Phone access over Tailscale (ADR-0004, not built yet); home Wi-Fi until then. The laptop is the server and stays on during rides. $0–5/month.
- Dev and tests use sanitized photos only, until the owner says otherwise.
- AI provider for M5: Anthropic (Claude Haiku 5.5), with a $2/month hard cap in code.

## Owner hands-on fix: done
Reworded the wrong-password message and updated the browser test (PR 4, CI green).

## Security follow-up
`npm run owner:password` used to show the password on screen while typing. Fixed in PR 5 (merged 2026-11-24).

## Milestone 3a: trips and destinations (done, PR 6)
- [x] Create, edit and delete trips. Delete needs a confirm box and takes the trip's stops with it.
- [x] Ordered stops: add from saved destinations, move up/down, remove. Positions can have gaps; pages number them 1, 2, 3.
- [x] Destinations with town, optional coordinates (both or neither) and a private flag. Can't be deleted while a trip uses it.
- [x] Sources per destination: http(s) link only, note, checked date.
- [x] Server-side checks on every field (`src/lib/form.ts`). Junk ids and bad input come back as a message, not a crash. *Evidence: `tests/unit/form.test.ts`, `tests/integration/trip-actions.test.ts`.*
- [x] Every server action sends a signed-out visitor to /login and changes nothing (11 actions, one test each). Pages too. *Evidence: same integration file, plus `tests/e2e/trips.spec.ts`.*
- [x] Owner tried it on the iPhone (2026-11-26): 2 trips, 8 destinations. Feedback fixed in the same PR:
  - A green "✓ Saved" note pops up after every save, then fades.
  - Trips list shows each trip's stops. Each stop links to its destination, a destination lists the trips it's on, and every page has a Trips | Destinations menu.
  - Private places now stay out of exports only. AI may read every record (owner decision).
  - Date box no longer pokes out of its card on iPhone Safari.
- [x] Owner re-checked the fixes on the iPhone (2026-11-26).

## Milestone 3b: look and feel (in a PR)
- [x] Owner picked a style on the impeccable decision page: **Valley Park Brochure** (black title band, warm paper, red numbered route line, Public Sans). Direction brief: `.impeccable/surfaces/`. Product record: `PRODUCT.md`.
- [x] Applied to every page, laptop first (3 columns on the trip page), one column on the phone. Drawn icons, friendly dates, themed focus and selection.
- [x] Export-spec card beside New trip, with a source link per line and a checked date (`src/lib/export-specs.ts`). Read from the official TikTok, Instagram and YouTube help pages on 2026-11-26. TikTok photo limits only appear in its developer docs, and the card says so. Instagram lists no Reel length, so none is shown.
- [x] Tests: 42 unit/integration, 2 browser tests, lint, typecheck, design detector clean.
- [x] Owner feedback (2026-11-26), same PR: Sign out removed (single owner; the logout route stays, unused). Export specs moved off the Trips page to `/specs` (not in the menu). Destinations grouped by trip, A to Z, in collapsible sections, with a small "New destination" button on top. "Northeast Ohio" dropped from the Trips page. Trips page now matches: a small "New trip" button at the top opens the form, trips listed below.
- [x] GitHub repo set to merge commits only (squash and rebase off), so each feature keeps its individual commits on main.
- [x] `npm run dev:lan` added: a live-reloading server for phone tests, so no restart after each change.
- [ ] Owner checks it on the iPhone.
- [ ] End of Milestone 3: visual explainer, quiz (logged in QUIZ-ANSWERS.md), hands-on fix.

Owner notes for later (2026-11-26): a route map on the trip page (for example Google Maps) as an in-field guide, and maybe a road-sign yellow accent. Both are in OPEN-QUESTIONS.md; neither is built.
