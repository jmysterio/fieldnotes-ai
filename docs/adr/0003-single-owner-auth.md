# ADR-0003: Single-owner password auth with server sessions

**Status:** Proposed · 2026-11-24

## Context
Only the owner uses the app, but it is reachable by every device on home Wi-Fi. The spec requires server-side authorization on every protected operation and media read before real photos are uploaded.

## Decision
- One owner account. The password hash (argon2id) is stored in `.env` and created by a setup script.
- Login creates a random session id stored in a `sessions` table and sent as an HTTP-only, SameSite=Strict cookie. Expiry is 30 days idle. Logout deletes the row.
- Every server route and the media route call `requireOwner()`. There is no `owner_id` on domain tables.
- Login is rate-limited with backoff.

## Alternatives
- **Auth.js / OAuth (e.g. Google).** Needs internet and a third-party IdP for a LAN app, and it's a lot of config for one person.
- **No auth (home network only).** Rejected: guests and IoT devices share the LAN, and the spec forbids postponing auth.
- **Passkeys.** Good UX, but more complex and needs HTTPS. A candidate for later.

## Consequences
- A small amount of code, and every piece is testable: a request without a cookie gets 401, a bad cookie gets 401, and an expired session gets 401.
- Adding a second user later means adding `owner_id` and real authorization checks. That's acceptable because it isn't a v1 goal.
