# STATUS

**Current milestone:** 2 (Walking skeleton). All 6 acceptance criteria pass. Waiting on the quiz, PR merge and the owner's hands-on fix.
**Last verified commit:** main `c754b8d` (Milestone 0–1 docs, merged 2026-11-24)
**App code:** login, sessions, health and me routes, a protected home page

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

## Owner hands-on fix (after CI is green, on its own branch)
Change the wrong-password message in `src/app/login/page.tsx` to your own wording. Run `npm run build` then `npm run e2e` and watch the browser test fail, because it checks the exact text. Update `tests/e2e/login.spec.ts` to match and run it again until it's green. Claude reviews before merge.

## Next task (proposed): Milestone 3, trips and destinations
CRUD for trips, ordered stops, destinations, and source references with a checked date. Server-side validation, plus a 401 test for every new route.
