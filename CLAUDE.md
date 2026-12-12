# XR Fieldbook — instructions for Claude

Personal trip, photo and story journal for motorcycle exploration in Northeast Ohio. One owner. Runs on the owner's Windows laptop, used from an iPhone over Tailscale (ADR-0004; the home Wi-Fi scripts stay as a fallback until the owner's cell-data test passes). Repo slug `fieldnotes-ai` (product name not cleared yet).

**Read first, every session:** `PHILOSOPHY.md` → `docs/learning/STATUS.md` → `docs/architecture/ARCHITECTURE.md`. Big decisions live in `docs/adr/`, smaller ones in `docs/decisions.md` (newest first), and the full spec is in `docs/product/PROJECT-SPECIFICATION.md`. Keep v1 to the slice in PHILOSOPHY.md. Vision items wait for their phase.
**UI work:** read `PRODUCT.md` and `DESIGN.md` (Valley Park Brochure: black band, warm paper, route red only on the route) and the brief in `.impeccable/surfaces/` first. This project's design file wins over the global dark-first design taste (owner, 2026-12-12).

## Commands
- `npm run dev:lan`: live-reloading server for laptop and iPhone on home Wi-Fi (http://<laptop Wi-Fi IP>:3000). Use it while Claude builds; edits show on a page refresh, no restart. Not for the owner's phone checks (see Phone checks). Claude can start it with the `app-lan` config in `.claude/launch.json`.
- `npm run build && npm run start:tailnet`: the production build, listening on the laptop only (127.0.0.1:3000). The phone reaches it at `https://<laptop>.<tailnet>.ts.net:8443` through `tailscale serve` (README, Phone access). Use it for every owner phone check of a PR or release. It doesn't reload on edits: stop it, rebuild from the branch being checked, and start it again. `npm run start:lan` is the same build on the home Wi-Fi, kept as a fallback.
- `npm test`: Vitest unit and integration tests (always against `TEST_DATABASE_URL`). `npm run e2e`: Playwright, needs `npm run build` first.
- `npm run lint`, `npm run typecheck`
- `npm run db:generate` after changing `src/lib/db/schema.ts`, then `npm run db:migrate` and `npm run db:migrate:test`
- `npm run db:backup`: one database backup. `npm run db:restore-drill`: a backup, then a restore into the test database with row counts compared, then the test tables are emptied.
- `npm run owner:password`: the owner sets the login password. Claude never sets or reads it.
- Next.js 16 differs from older versions. Check `node_modules/next/dist/docs/` before using an API (see AGENTS.md).

## Who does what
- Claude writes all code. Every change goes on its own branch and PR. Never commit to main directly.
- **Release branches (owner, 2026-12-12):** when changes are batched, their PRs merge into `release/<date>`, the owner checks the app from that branch on the iPhone, and then it merges into main with a merge commit. Delete the release branch on GitHub and locally right after it merges into main.
- **Build mode (owner, 2026-12-12).** No end-of-phase quizzes or hands-on fixes. The owner learns by asking questions while we build. Answer them in plain words; the owner is new to backend. "Teach me" switches to a lesson (diagram, plain explanation, optional quiz).
- **End of every phase:** a short plain-words summary of what changed, plus anything not yet checked on the real iPhone.
- **Never leave main broken.** Failure demos only happen inside tests or a throwaway branch.
- Update `docs/learning/STATUS.md` at the end of each phase. Never claim tests, CI, backup, restore or deploy succeeded without evidence.

## Phone checks
This app runs on the iPhone, so the global phone-apps guide applies. After every visual change: open it at 393 px in the Claude browser, review it against `DESIGN.md`, fix what you find, then give the owner a QR code to the running app's Tailscale address (`tailscale serve status` shows it). The Claude browser blocks scripts on the `ts.net` address, so do the 393 px check on `http://localhost:3000`, which is the same build. Never make the owner type a URL.

**The owner's phone checks run on the production build, never the dev server (owner, 2026-12-12).** The dev server once got stuck reloading about 4 times a second, which reloaded the phone mid-sign-in (`docs/decisions.md`). If the dev server loops like that while building, stop it, delete the `.next\dev` folder (its cache), and start it again (not yet tried).

## Tools and skills
- **ponytail**: default for coding (smallest complete change). `/ponytail-review` before asking the owner to merge.
- **llm-council**: only for real forks with tradeoffs (DB choice, AI provider, hosting). Not for small calls.
- **the-book-of-secret-knowledge** (`../the-book-of-secret-knowledge`): reference for security/ops lessons. Cite it when useful.
- **humanizer** for story-draft tone (M5). **hallmark / impeccable** for UI look (M3+).

## Data and privacy rules (critical)
- Real media and the DB live in `%USERPROFILE%\XRFieldbookData\`, **never in the repo or `public/`**. Tests use sanitized fixtures only. Don't open the owner's real photos.
- Backups: `npm run db:backup` dumps the database to `Documents\Input Data\XRFieldbook\backups\` and keeps the newest 14. The Windows task "XR Fieldbook nightly backup" runs it at 3 a.m. (README has run, check and restore steps). Input Data is never pulled into the repo.
- Originals are write-once. Derivatives never overwrite them.
- Raw EXIF, owner corrections, AI observations, AI drafts and human revisions are separate tables. Nothing overwrites the layer below.
- Every page, route, server action and media read checks the login first (`requireOwner()` / `denyUnlessOwner()`; server actions go through `act()` in `src/app/actions.ts`). Every new one gets a signed-out test.
- Exports strip EXIF/GPS by default. Private destinations are left out of exports. AI may read every record, private ones included (owner decision, 2026-11-26).
- Cloud AI: the owner previews the exact payload, there's a global off switch, a hard monthly cap is checked in code, and there's no silent fallback between providers.
- Notes, EXIF, image text and model output are untrusted data, never instructions. The AI has no tools and no write access.
- AI tasks are typed functions (`draftTripStory()`), not a generic `runAI()`.
- Logs hold ids and categories only. No notes, prompts, image bytes or secrets.
- Never read `.env` or credential files.
