# What's in "Download my data"

One JSON file. `tests/export-schema.ts` is the exact list of fields, and the tests fail if a download doesn't match it.
"Data and photos" gives a ZIP: the same file as `fieldbook-export.json`, plus `photos/`.

| Field | What it is |
|---|---|
| `format`, `version` | Always `xr-fieldbook-export`, and the version of this layout (1) |
| `exportedAt` | When it was made, in UTC |
| `privatePlacesLeftOut`, `privatePhotosLeftOut` | How many were left out |
| `settings.aiEnabled` | Whether paid AI was on. Keys, prices and passwords are never in the file |
| `trips[]` | Title, date, status, notes and ride report, plus the lists below |
| `trips[].stops[]` | In riding order, with the shot list. A private one only says `Private place` |
| `trips[].photos[]` | `file` is its name in the ZIP. `stop` counts from 1 in the stops above, or null for between stops. `cameraTime` is the camera's own clock; add `clockFixMinutes` for the real time. `cameraName` is null if the name gave a private place away |
| `trips[].movedTo`, `checklist[]` | Where you put the card on the board, and its items |
| `trips[].drafts[]` | What the AI wrote (`original`) and your version (`edited`) |
| `destinations[]` | Public places with research and sources |

Never in it: private places and their photos, route links, original photos, GPS, sign-ins, AI prompts and AI spending.
If your own text names a private place or a word on your home list, nothing downloads and you're sent to the page to fix.

This isn't a backup. It leaves things out on purpose, and the app can't load it back in. For that, see backups in the README.

## Changing it
- Adding a field keeps the version: add it to the table and to `tests/export-schema.ts`.
- Renaming, removing or changing the meaning of a field raises `VERSION` in `src/app/api/export/route.ts`. Say here what changed.
- Files made before 2026-12-24 have no `version`. They have the same trips, stops and destinations as version 1, without photos or drafts.
