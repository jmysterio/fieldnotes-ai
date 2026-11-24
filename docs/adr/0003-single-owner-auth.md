# ADR-0003: Single-owner password auth with server sessions

**Status:** Accepted · 2026-11-24 (implemented in M2)

## Context
Only the owner uses the app, but it is reachable by every device on home Wi-Fi. The spec requires server-side authorization on every protected operation and media read before real photos are uploaded.

## Decision
- One owner account. The password hash (scrypt, from Node's built-in `crypto`, so there's no native dependency to build on Windows) is stored in `.env` by `npm run owner:password`.
- Login creates a random token. Only its SHA-256 is stored in a `sessions` table, and the token itself is sent as an HTTP-only, SameSite=Strict cookie. Expiry is 30 days idle. Logout deletes the row.
- Pages call `requireOwner()` and route handlers call `denyUnlessOwner()`. There is no `owner_id` on domain tables.
- Login is locked for 5 minutes after 5 wrong passwords (in memory, single process). Login and logout reject cross-site POSTs by checking the `Origin` header.

## Alternatives
- **Auth.js / OAuth (e.g. Google).** Needs internet and a third-party IdP for a LAN app, and it's a lot of config for one person.
- **No auth (home network only).** Rejected: guests and IoT devices share the LAN, and the spec forbids postponing auth.
- **Passkeys.** Good UX, but more complex and needs HTTPS. A candidate for later.

## Consequences
- A small amount of code, and every piece is testable: a request without a cookie gets 401, a bad cookie gets 401, and an expired session gets 401.
- Adding a second user later means adding `owner_id` and real authorization checks. That's acceptable because it isn't a v1 goal.
