---
version: 1
slug: "src-app-trips-id-page-tsx"
primary_target: "src/app/trips/[id]/page.tsx"
related_targets: ["src/app/page.tsx","src/app/destinations/page.tsx","src/app/destinations/[id]/page.tsx","src/app/login/page.tsx"]
---

Scope: the whole signed-in app shell (trips list, trip page, destinations list, destination page) plus login. Mode: Operate. Laptop first (about 75% of use), iPhone for checking stops and quick notes.

Audience and job: the owner plans weekly rides around Northeast Ohio, reads back old trips, and checks a trip's stops and sources. Success: the stop order and what each place is reads at a glance; every save is confirmed.

Constraints: standard web controls only; works with JavaScript off (server actions); private places marked; export specs shown when creating a trip.

## Direction contract

THESIS: Each trip reads like a National Park Service brochure for the owner's own ride. The black title band and a red numbered route line carry the trip. It refuses the default grey card dashboard.

OWN-WORLD: Brochure black band (#111) over warm paper (#F3F1EA), white panels with hairline rules, route red (#C8102E) only on the route line and stop numbers, park green (#4F7A3A) for saved and success, water blue (#2F6DA3) for links. One face, Public Sans, set heavy for titles and regular for text. Square corners and drawn line icons.

STORY: The owner sees every trip with its stops in order, opens one, and understands the route from top to bottom. They reorder or add stops in place and get a green confirmation. Sources sit beside the route with their checked dates.

FIRST VIEWPORT: The black band, 120px on a laptop, holds the page title in heavy 48px type and the Trips / Destinations nav at right. A meta line sits under it (date, stop count). On the laptop, a three-column grid: trip list (300px), the route (flexible), and sources, notes and export specs (380px). On the phone it collapses to one column with the route first. The primary action (Add stop) sits directly under the route.

FORM: Valley Park Brochure, position 1 on the grounded list (taken as IMPECCABLE'S PICK over the assigned direction). seed:96b2382dab422e83. Signature move: the stop list drawn as a vertical red route line joining numbered red stop markers.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Unresolved: field note logging away from home Wi-Fi (PRODUCT.md open decision). No real map yet; the route line is a schematic, not geography. The owner chose this direction for its map panel: a later route map (for example Google Maps) belongs in the trip page's right column, above the sources. Colors: the owner may want a road-sign yellow accent later; keep the brochure palette until asked.
