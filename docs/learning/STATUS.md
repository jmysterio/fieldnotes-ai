# STATUS

**Current milestone:** 0–1 (Constraints + thin architecture). Docs written, **awaiting owner review**
**Last verified commit:** none yet (first PR open)
**App code:** none

## Done in this milestone
- [x] Constraints captured ([ARCHITECTURE.md § Constraints](../architecture/ARCHITECTURE.md#constraints-confirmed-2026-11-24))
- [x] First-release scope, non-goals and acceptance demo
- [x] Context/container diagram with trust boundaries
- [x] Conceptual data model
- [x] Deployment/storage recommendation ([ADR-0001](../adr/0001-local-first-operating-model.md), [ADR-0002](../adr/0002-postgresql-database.md))
- [x] Job design, threat sketch, risk list
- [x] Auth decision ([ADR-0003](../adr/0003-single-owner-auth.md))
- [x] Database choice: owner picked PostgreSQL (ADR-0002)
- [ ] Owner review of ADR-0001 and ADR-0003
- [ ] Phase 0–1 quiz

## Known failures
None (nothing runs yet).

## Active assumptions
- Home Wi-Fi only. The laptop is the server. $0–5/month.
- Dev and tests use sanitized photos only, until the owner says otherwise.
- AI provider for M5: Anthropic (Claude Haiku 5.5), with a $2/month hard cap in code.

## Next task (proposed, NOT started): Walking skeleton (Milestone 2)

**Goal:** an app that runs, has a login, has a database, and proves that a logged-out request is denied. It also gets opened once from the iPhone.

**Likely files**
- `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example`
- `src/app/(auth)/login/page.tsx`, `src/app/page.tsx` (protected home, "Trips coming soon")
- `src/app/api/health/route.ts` (public), `src/app/api/me/route.ts` (protected)
- `src/lib/auth/` (`hashPassword`, `createSession`, `requireOwner`), `src/lib/db/` (Drizzle + PostgreSQL, `sessions` table), `drizzle/` migration
- `scripts/set-owner-password.ts`
- `tests/unit/auth.test.ts`, `tests/e2e/login.spec.ts`
- `.github/workflows/ci.yml` (lint, typecheck, unit, build, e2e)

**Acceptance criteria**
1. `npm run dev` serves the login page. The wrong password shows an error, and the right one lands on the home page.
2. `GET /api/me` without a cookie returns **401**, with a tampered cookie **401**, and with a valid session **200**.
3. Logout deletes the session, and the old cookie then gets 401.
4. The DB file lives in `XRFieldbookData/db/`, not in the repo. `git status` stays clean after running.
5. CI is green on the PR (real Actions run linked, not just claimed).
6. Manual: a production build opened from the iPhone on home Wi-Fi shows the login page.

**Tests:** unit tests for hash/verify and session expiry; e2e tests for login, logout and 401 without a cookie.

**Risks:** Windows firewall prompt, LAN IP binding, and installing PostgreSQL on Windows (service account, port 5432 bound to localhost only, password kept in `.env`).

**Owner hands-on fix (after merge, own branch):** change the login error message text and run `npm test` to see what breaks and why.
