# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One owner: a motorcycle rider who explores Northeast Ohio on a Honda XR150L and photographs and films what they find (creator handle XploreR150). About 75% of use is on a Windows laptop at home: researching destinations, building trips, reading back old notes, and later sorting photos and preparing posts. The rest is on an iPhone: checking a trip's stops and destinations, opening the route in Google Maps, logging quick notes, and later labeling photos. Never used while riding.

## Product Purpose
A personal trip, photo and story journal that grows toward an AI creator studio. v1: before a ride, save destinations and a trip plan; after it, attach selected photos and notes, generate an editable story draft grounded in those records, and export a privacy-checked content package. Success means the owner actually uses it for every weekly ride and gets posts out of it faster.

## Positioning
Built around the owner's own ride records. Every AI suggestion comes from saved trips, stops, sources and photos, and a photo can only be labeled with one of that trip's stops. The AI never invents places or facts.

## Operating Context
- A typical trip is weekly, with about 3 ordered stops. Destinations are saved once and reused as stops on any trip. Each destination can carry dated sources (links checked before riding).
- The camera is usually a Fujifilm with no GPS, so locations come from the trip's stops, not photo metadata.
- Posts go to TikTok, Instagram and YouTube. The owner edits on the laptop and exports from there.
- Runs locally on the laptop. The iPhone reaches it over Tailscale (ADR-0004), so it works away from home while the laptop is on and awake. Until that is built: home Wi-Fi only (ADR-0001).

## Capabilities and Constraints
- Built so far: single-owner login; trips with ordered stops; destinations with town, optional coordinates, a private flag and dated sources.
- Budget $0 to $5 a month. No hosting.
- Private places are left out of exports. AI may read every record (owner decision, 2026-11-26).
- **Future idea (owner, 2026-11-26), not built:** a route map on the trip page (for example Google Maps), so the trip works as a guide in the field: where to stop and what each stop is for. It is why the owner chose the park-brochure look. **Now in the April 1 target (owner, 2026-12-12):** plan the route in Google Maps on the laptop, save its share link on the trip, and show an embedded map on the phone's trip page that opens the Google Maps app. See `docs/decisions.md`.
- **Decided (owner, 2026-12-12):** no offline copy on the phone. The phone reaches the laptop over Tailscale, and Google Maps needs signal anyway. Field input stays small: mark a stop visited or add a location (wanted, not deal breakers). A photo from the phone to document a visit comes after April.

## Brand Commitments
Product name XR Fieldbook (not yet cleared). No visual brand exists yet for XploreR150 or the app; the app's style is free to lead.

## Evidence on Hand
Real data: the owner's own trips and destinations (about 2 trips and 8 destinations as of 2026-11-26). No photos imported yet. No users, testimonials or metrics; none should be invented.

## Product Principles
1. It has to work. A smaller app that works beats a bigger one that might.
2. The owner approves anything before it leaves the app.
3. Originals are never modified, and the AI never invents facts or places.
4. Laptop first for heavy work, phone for quick checks and notes. Both must feel complete.
5. Plain code before AI, AI before agents.
