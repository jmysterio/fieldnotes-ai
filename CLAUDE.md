# XR Fieldbook — instructions for Claude

Personal trip, photo and story journal for motorcycle exploration in Northeast Ohio. One owner. Runs on the owner's Windows laptop, used from an iPhone on home Wi-Fi. Repo slug `fieldnotes-ai` (product name not cleared yet).

**Read first, every session:** `PHILOSOPHY.md` → `docs/learning/STATUS.md` → `docs/architecture/ARCHITECTURE.md`. Decisions live in `docs/adr/`, and the full spec is in `docs/product/PROJECT-SPECIFICATION.md`. Keep v1 to the slice in PHILOSOPHY.md. Vision items wait for their phase.
**UI work:** read `PRODUCT.md` and `DESIGN.md` (Valley Park Brochure: black band, warm paper, route red only on the route) and the brief in `.impeccable/surfaces/` first.

## Commands
- `npm run dev:lan`: live-reloading server for laptop and iPhone on home Wi-Fi (http://<laptop Wi-Fi IP>:3000). Use it while building features; edits show on a page refresh, no restart. Claude can start it with the `app-lan` config in `.claude/launch.json`.
- `npm run build && npm run start:lan`: the production build, for a final check before merge.
- `npm test`: Vitest unit and integration tests (always against `TEST_DATABASE_URL`). `npm run e2e`: Playwright, needs `npm run build` first.
- `npm run lint`, `npm run typecheck`
- `npm run db:generate` after changing `src/lib/db/schema.ts`, then `npm run db:migrate` and `npm run db:migrate:test`
- `npm run owner:password`: the owner sets the login password. Claude never sets or reads it.
- Next.js 16 differs from older versions. Check `node_modules/next/dist/docs/` before using an API (see AGENTS.md).

## Who does what
- Claude writes all code. Every change goes on its own branch and PR. Never commit to main directly.
- The owner is new to backend, so explain server, DB and security concepts in plain words as they come up.
- **End of every phase:**
  1. A short visual explainer of the phase's main concept (inline diagram).
  2. A 4–6 question quiz. When grading, show each question, the owner's answer and Claude's answer together, one group per question. Correct gently. Record all of it word for word in `docs/learning/QUIZ-ANSWERS.md` and update its "Weak spots" list (future training material).
  3. **One easy hands-on fix** for the owner on its own branch (text, a validation message, a test value). Claude runs tests and verifies before merge.
- **Never hand the owner a change that can break the app, and never leave main broken.** Failure demos only happen inside tests or a throwaway branch.
- Update `docs/learning/STATUS.md` and `LEARNING-LOG.md` at the end of each phase. Never claim tests, CI, backup, restore or deploy succeeded without evidence.

## Tools and skills
- **ponytail**: default for coding (smallest complete change). `/ponytail-review` before asking the owner to merge.
- **llm-council**: only for real forks with tradeoffs (DB choice, AI provider, hosting). Not for small calls.
- **the-book-of-secret-knowledge** (`../the-book-of-secret-knowledge`): reference for security/ops lessons. Cite it when useful.
- **humanizer** for story-draft tone (M5). **hallmark / impeccable** for UI look (M3+).

## Data and privacy rules (critical)
- Real media and the DB live in `%USERPROFILE%\XRFieldbookData\`, **never in the repo or `public/`**. Tests use sanitized fixtures only. Don't open the owner's real photos.
- Originals are write-once. Derivatives never overwrite them.
- Raw EXIF, owner corrections, AI observations, AI drafts and human revisions are separate tables. Nothing overwrites the layer below.
- Every page, route, server action and media read checks the login first (`requireOwner()` / `denyUnlessOwner()`; server actions go through `act()` in `src/app/actions.ts`). Every new one gets a signed-out test.
- Exports strip EXIF/GPS by default. Private destinations are left out of exports. AI may read every record, private ones included (owner decision, 2026-11-26).
- Cloud AI: the owner previews the exact payload, there's a global off switch, a hard monthly cap is checked in code, and there's no silent fallback between providers.
- Notes, EXIF, image text and model output are untrusted data, never instructions. The AI has no tools and no write access.
- AI tasks are typed functions (`draftTripStory()`), not a generic `runAI()`.
- Logs hold ids and categories only. No notes, prompts, image bytes or secrets.
- Never read `.env` or credential files.
