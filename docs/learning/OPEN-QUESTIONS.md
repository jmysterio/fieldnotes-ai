# Open questions

| Question | Why it matters | Needed by |
|---|---|---|
| Weekly time: answered (2026-12-12), 2–4 hours a week, build mode. Target: the whole app by April 1, 2027 | Pace and how big each PR is | done |
| Rough photo collection size and typical batch per ride | Upload limits, thumbnail job sizing, backup drive size | M4 |
| Real photos during development, or sanitized only? | Privacy of what Claude Code can see | M4 |
| Backup target: answered, the Input Data folder for now, the homelab later (2026-12-12). Off-laptop copy answered (2026-12-12): raw media already lives on external SSDs and finished posts go to Google Drive. The database backup stays on the laptop until the homelab (owner accepts the risk). | Restore drill target, real protection against disk failure | done |
| Final product name, domain, `@XploreR150` handle availability | Only before anything goes public | before going public |
| Visual-aid repo to clone later? | Phase lessons | any time |
| Editing external drive letter, for the Claude Code deny rules | Hard-block Claude from reading real photos | M4 (before real imports) |
| Route map: **moved into the April target (2026-12-12).** Google Maps chosen, field access via Tailscale. Still open: the route test result. Embedded map key answered (2026-12-12): the owner sets up the Google Cloud key and billing account by hand, using the checklist in `docs/decisions.md`. | Unblocks C7 in STATUS | April |
| Where export specs live (owner, 2026-11-26): for now a page at `/specs`, not in the menu. Move them onto the social media posts page when that is built | So the reference sits where editing and exporting happen | posts page milestone |
| Color refresh (owner, 2026-11-26): the brochure palette may feel plain; road-sign yellow from the Mill Floor option is a candidate accent | Keep current brochure colors until the owner asks | any time |
| Google saved lists: import a Google Takeout export file instead of a live sync (Google has no public API for saved lists) | Saves retyping places you already saved | after April |
| Cameras and video: GoPro Hero 13 (has GPS) and a 360 camera still being picked. Does video move ahead of photos for TikTok and YouTube? | Order of the next phases, and the "Fujifilm with no GPS" assumption | next phase planning |
| Shot list per stop: decided as a feature (2026-12-12). When does it get built: with the April core, or with the photo phase? | It's a phone screen like the check-off, so it could ride along cheaply | next planning session |
| Phone extras: mark a stop visited, add a location from the phone, a photo to document a visit | Wanted, not deal breakers. The first two are small saves; the photo is upload work | after the April core works |
| TikTok photo carousel: best shape and size. The saved specs only say "up to 1080p" (from TikTok's developer docs) | Piece #6 of the post package | before the posts phase |
| Captions and titles: answered (2026-12-12), the AI drafts them from the owner's research and after-ride notes. Research is saved per destination; drafts follow the humanizer rules. | Done | — |
| Finished files: partly answered (2026-12-12). They live in their own laptop folder, never in the repo, and Google Drive moves them to the phone for now. Still open: should the app read that folder and hand files to the phone's Share button? | Removes the Drive step when posting from the phone | posts phase build |
| Share-sheet test: does one full edited video move from the laptop to the iPhone cleanly? | The riskiest part of the posts phase | before the posts phase is built |
| Other desktop features the owner wants to add | Posts dashboard added 2026-12-12. Any others? | next planning session |
| Future idea (owner, 2026-12-12): a free, Hootsuite-style auto-poster. Not REA: it explains how apps work, and its own rules forbid copying another product. Posting is free through each platform's official API, but TikTok and YouTube keep posts private until the app passes their audit. Look first at Postiz, an open-source Hootsuite alternative you can host yourself (buy before build) | Auto-posting without paying | after April, not planned |
| Editing tools research session (owner, 2026-12-12): try what Claude can do with the Adobe account, and try the ArtCraft video editor hands-on, cutting the same GoPro clip in each | Can shape the photo and edit steps, and settles the video editor | January |
| Video editor for the long YouTube cut: Premiere again, Artcraft, or a new app | Editing workflow and the file formats coming out of it | before the first real edit |
