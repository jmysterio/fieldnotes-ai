# ADR-0004: Phone access over Tailscale

**Status:** Accepted · 2026-12-12 (owner). Built 2026-12-12, waiting on the owner's cell-data test (STATUS C4). Amends [ADR-0001](0001-local-first-operating-model.md).

## Context
The owner plans trips at the laptop. Out on a ride, the phone only needs the trip page and its Google Maps route link, plus maybe a quick save (stop visited, new location). Today the app only works on home Wi-Fi. The global default for phone apps is Tailscale, which worked well for Kaizen. MagicDNS and HTTPS certificates are already on in the owner's tailnet. Rides last a few hours, and the owner already leaves the laptop on.

## Decision
- The iPhone reaches the app at the laptop's Tailscale address. The laptop stays on and awake at home during rides.
- No offline copy on the phone. Google Maps needs cell signal to navigate anyway, so an offline copy adds work for almost no gain.
- How it gets built (Claude's call, change if wrong): serve the app over Tailscale's https address with `tailscale serve`, so the app can listen on the laptop only, no longer on the whole home Wi-Fi. Keep the home Wi-Fi scripts until the Tailscale path is proven on the phone.

## Alternatives
- **Offline copy on the phone that syncs at home (Kaizen style).** Works with the laptop off, but it's a second data store and sync code for little gain. Rejected.
- **Hosted app.** Rejected in ADR-0001 (budget, privacy).
- **Home Wi-Fi only.** Can't open the trip page at a stop. Rejected.

## Consequences
- The trip page works anywhere the phone has signal, as long as the laptop is on.
- Laptop off, asleep or offline means no app on the ride. Accepted. Windows sleep and lid settings must be checked (STATUS C5).
- https gives the phone a secure context, which later features (camera, install to Home Screen) need.
- The login's same-site check compares the `Origin` header with the `Host` header. `tailscale serve` keeps the browser's `Host` (with the `:8443` port), so no change was needed. It also sets `X-Forwarded-Proto: https` and overwrites any forwarded headers a client sends, so Next sees https and the session cookie is `Secure`. Tested on 2026-12-12.
- Tailscale must be connected on the iPhone. The phone check QR code points at the Tailscale address.
