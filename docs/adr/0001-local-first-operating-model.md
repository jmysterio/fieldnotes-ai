# ADR-0001: Local-first operating model

**Status:** Proposed · 2026-11-24 · Amended 2026-12-12: phone access moves to Tailscale ([ADR-0004](0004-tailscale-phone-access.md)), and backups go to the Input Data folder for now (`docs/decisions.md`)

## Context
Budget is $0–5/month. The phone only needs the app at home. The owner is new to backend and ops. The spec requires a deployment and persistence decision before uploads.

## Decision
Run the app and worker on the owner's laptop. Store data in `%USERPROFILE%\XRFieldbookData\`, outside the repo. The iPhone connects over home Wi-Fi. Backups go to a separate drive.

## Alternatives
- **Hosted app + managed DB + private object storage.** Works away from home and is always on. Rejected for now: over budget, and it adds TLS, secrets, storage policy and cost alerting before the app does anything useful.
- **Hybrid (local DB, cloud media).** It's the most complex option with no clear benefit.

## Consequences
- Nothing to pay and fewer moving parts.
- Media stays on hardware the owner controls.
- The app is unavailable when the laptop is off or asleep, and there's no access away from home. (Away-from-home access changed by ADR-0004.)
- The LAN still counts as untrusted, so auth is required ([ADR-0003](0003-single-owner-auth.md)).
- Revisit when remote access becomes a real need. Because storage access goes through `lib/storage`, swapping in object storage is a contained change.
