# STATUS

**Current milestone:** 3a (trips and destinations) is built and in a PR, waiting for the iPhone check. Milestone 2 is done.
**Last verified commit:** main `e3e22de` (password prompt fix, merged 2026-11-24)
**App code:** login and sessions, trips with ordered stops, destinations with sources and a private flag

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
- Home Wi-Fi only. The laptop is the server. $0–5/month.
- Dev and tests use sanitized photos only, until the owner says otherwise.
- AI provider for M5: Anthropic (Claude Haiku 5.5), with a $2/month hard cap in code.

## Owner hands-on fix: done
Reworded the wrong-password message and updated the browser test (PR 4, CI green).

## Security follow-up
`npm run owner:password` used to show the password on screen while typing. Fixed in PR 5 (merged 2026-11-24).

## Milestone 3a: trips and destinations (in a PR)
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
- [ ] Owner re-checks the fixes on the iPhone.

## Next: Milestone 3b, look and feel
Pick the app's font and style (impeccable), and add the export-spec card on trip creation. Take the TikTok/Instagram/YouTube numbers from official pages.
