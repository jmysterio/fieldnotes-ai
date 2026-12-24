# XR Fieldbook — Architecture (Assignment 01)

**Status:** Proposed. Waiting for owner review. No application code exists yet.
**Inputs:** [PROJECT-SPECIFICATION.md](../product/PROJECT-SPECIFICATION.md), [PHILOSOPHY.md](../../PHILOSOPHY.md), owner answers from 2026-11-24.

## Constraints (confirmed 2026-11-24)

| Item | Value | Source |
|---|---|---|
| OS | Windows 11 Home 10.0.26200 | detected |
| CPU / RAM | i9-12900H (14 cores) / 16 GB | detected |
| GPU | RTX 3070 Ti Laptop, 8 GB VRAM (+ Iris Xe) | detected |
| Free disk | ~600 GB on C: | detected |
| Tooling | Node 26, Ollama 0.40, gh CLI. No Docker. PostgreSQL to be installed in M2 | detected |
| Phone access | iPhone over **Tailscale** ([ADR-0004](../adr/0004-tailscale-phone-access.md), 2026-12-12). Home Wi-Fi until built | owner |
| Budget | **$0–5 / month** hosting + AI combined | owner |
| Backend experience | Basically none. Frontend React/TS/Tailwind from Kaizen | owner |
| Coding | Claude writes all code. Build mode: no quizzes, owner asks as we go (2026-12-12) | owner |
| Unknown | Weekly time, first-use date, collection size, real vs sanitized dev photos | see [OPEN-QUESTIONS](../learning/OPEN-QUESTIONS.md) |

---

## 1. First-release scope

**Promise:** Before a ride, I save destinations and a trip plan. After a ride, I attach selected photos and notes, generate an editable draft grounded in those records, and export a privacy-checked content package.

**In:** trips, ordered stops, destination notes and source links (with checked date), JPEG/PNG upload, thumbnails, basic EXIF, manual location/time entry for photos without GPS (e.g. Fujifilm), manual tags, plain search and filters, one cloud AI task (`draftTripStory`), editable drafts with the AI original kept, export of text and resized images with GPS stripped by default, owner login, backup and restore, a job status page, and pages that read well on a phone.

**Export-spec reminder (owner request, 2026-11-24):** the trip-creation and upload screens show a compact "how to edit and export" card for TikTok, Instagram and YouTube, covering photos and videos: file type, aspect ratio, resolution, max size and length. It lives in one static data file in the repo, with no API and no scraping. Every platform entry has a source link and a "last checked" date, and the card flags entries older than 90 days because platforms change their specs. The numbers are checked against each platform's official help pages when the feature is built, not written from memory. Video specs are shown even though the app doesn't ingest video in v1, because they guide editing.

**Out (future phases of the [creator-studio vision](../../PHILOSOPHY.md)):** navigation and route or safety advice, video, RAW, direct publishing, content calendar, analytics, public site, multi-user, offline sync, RAG/vector search, MCP, agents, Hermes, hosted deployment.

**Acceptance demo:** the 9-step scenario in spec §3. Step 9 restores into a *clean folder* on this laptop.

## 2. Context / container diagram

```mermaid
flowchart TB
  subgraph Home["Home Wi-Fi (untrusted LAN: other devices, guests)"]
    Phone["iPhone browser"]
    subgraph Laptop["Owner laptop (trusted)"]
      Web["Next.js app<br/>UI + server routes<br/>auth check on every route"]
      Worker["Worker process<br/>same repo"]
      DB[("PostgreSQL<br/>trips, metadata, jobs, drafts")]
      Media[["Media folder outside repo<br/>originals (read-only)<br/>derivatives"]]
      Backup[["Backup target<br/>Input Data folder"]]
    end
    Phone -- "LAN HTTP + session cookie" --> Web
  end
  Web --> DB
  Worker --> DB
  Worker --> Media
  Web -- "authorized stream only" --> Media
  DB -. "nightly copy" .-> Backup
  Media -. "nightly copy" .-> Backup
  Worker == "LEAVES SYSTEM:<br/>approved facts + resized image,<br/>GPS stripped" ==> Claude["Anthropic API<br/>(Claude Haiku 5.5)"]
```

Trust boundaries:
- **Laptop ↔ LAN.** Everything on the network is untrusted. Every route checks the session server-side.
- **Laptop ↔ Anthropic.** This is the only path out of the system. The owner sees a preview of exactly what will be sent, then approves it.
- **Notes, EXIF, image text and model output** are all untrusted content, even when they come from inside the laptop.

## 3. Conceptual data model

```mermaid
erDiagram
  TRIP ||--o{ TRIP_STOP : "ordered"
  DESTINATION ||--o{ TRIP_STOP : ""
  DESTINATION ||--o{ SOURCE_REFERENCE : "evidence"
  TRIP ||--o{ MEDIA_ASSET : ""
  DESTINATION |o--o{ MEDIA_ASSET : "optional"
  MEDIA_ASSET ||--|| MEDIA_METADATA : "raw EXIF, never edited"
  MEDIA_ASSET ||--o{ METADATA_CORRECTION : "owner fixes"
  MEDIA_ASSET ||--o{ MEDIA_DERIVATIVE : "thumb, resized"
  TRIP ||--o{ CONTENT_DRAFT : "AI output, immutable"
  CONTENT_DRAFT ||--o{ CONTENT_REVISION : "human edits"
  PROCESSING_JOB }o--|| MEDIA_ASSET : "or draft"
  TAG }o--o{ TRIP : ""
```

Ownership rules:
- One owner, so there is **no `owner_id` column** (see [ADR-0003](../adr/0003-single-owner-auth.md)). If multi-user ever happens, adding it is a migration.
- Each information kind gets its own table. Raw EXIF lives in `media_metadata`, owner fixes in `metadata_correction`, AI text in `content_draft`, and edits in `content_revision`. Nothing overwrites the layer below it.
- `media_asset` stores the checksum (SHA-256), size, detected type, original filename, upload state, and privacy class. The file path is derived from the checksum, so identical bytes are detected as duplicates.
- `destinations.is_private` (home, friends' places) keeps that destination out of exports. **Replaced 2026-12-24:** the master plan keeps private places out of AI input and maps too. Before that, AI input was not filtered by it: the owner wants every record available to AI (decision 2026-11-26). Cloud calls still show the exact payload for approval first.
- **Photo → stop labeling (owner idea, 2026-11-24):** a typical trip is weekly with ~3 stops. Each photo is assigned to one of *that trip's* stops (or "between stops"), never to a free-form place. Suggestions can come from EXIF GPS or capture time compared with the stop times, or later from AI, but they are only suggestions. The owner confirms them, and the confirmed stop is saved as a user assertion. The AI can only choose from the trip's stop list and can never create a new location.
- **Photos without GPS are the normal case (owner, 2026-11-24).** The Fujifilm camera usually writes no GPS, so the design never depends on it.
  - *Location:* the owner assigns a stop to a whole import batch in one step ("these 12 photos → Stop 2"), then fixes individual photos if needed. The photo's location comes from that stop's destination, so there's no per-photo coordinate typing. A per-photo pin override can be added later if it turns out to be needed.
  - *Capture time:* if the camera clock was wrong (time zone, daylight saving), the owner enters one offset for the batch ("+1 h"). It's saved as a correction, and the raw EXIF time is kept untouched.
  - *Storage:* owner-entered values go in `metadata_correction` with `source = owner`. Raw `media_metadata` stays empty, so "missing stays missing" still holds for camera data. The UI shows which values came from the camera and which came from the owner.
  - *Exports:* exports still strip GPS by default, including locations that came from a stop.
  - *Video (after v1):* clips use the same `media_asset` + metadata + correction tables, so manual entry works the same way when video arrives.
  - *Optional later:* some Fujifilm bodies can tag location from the phone over Bluetooth (Fujifilm's phone app). If that's turned on, GPS shows up as camera data and stop suggestions get easier. Nothing depends on it.
- `audit_event` records login, export, AI send and delete events, with ids only and no content.

## 4. Deployment and storage

| | Local-first (recommended) | Hosted + object storage |
|---|---|---|
| Cost | $0 | ~$5–15/mo hosting + storage. Over budget |
| Phone away from home | No | Yes |
| Privacy | Media never leaves the laptop except approved AI sends | Third-party storage and access policy |
| Ops to learn | Process start, backup to a drive | TLS, secrets, storage policies, cost alerts |
| Laptop asleep or off | App unavailable | Always on |

**Recommendation:** run local-first ([ADR-0001](../adr/0001-local-first-operating-model.md)).
- Data lives at `%USERPROFILE%\XRFieldbookData\` with `originals\`, `derivatives\`, `pg\` (database files) and `tmp\`, all outside the repo.
- Backups: a nightly database dump into `Documents\Input Data\XRFieldbook\backups\` for now, the homelab server later (owner, 2026-12-12). Built: `scripts/backup.mts`, run and restore steps in the README.
- The database is PostgreSQL, running as a local Windows service ([ADR-0002](../adr/0002-postgresql-database.md)).

**Early deployment experiment (Milestone 2):**
- Run `next build && next start` bound to the LAN IP.
- Open the app from the iPhone and confirm that a logged-out request to a media URL gets a 401.
- Copy the data folder plus DB to a clean folder, start the app against it, and confirm the data is there.

**Assumption to check in M2:** Windows Firewall is allowed for that one port on *Private* networks only.

## 5. Background jobs

A `processing_jobs` table in PostgreSQL and one worker process (`npm run worker`) that polls every ~2 seconds. No queue library.

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running : worker claims (FOR UPDATE SKIP LOCKED)
  running --> succeeded
  running --> queued : retryable error, attempts < max (backoff)
  running --> failed : permanent error or attempts = max
  queued --> cancelled : owner cancels
  running --> queued : stale (heartbeat older than 5 min) → recovered on worker start
```

Each job has these columns: `type`, `resource_id`, `status`, `attempts`, `max_attempts`, `idempotency_key` (UNIQUE), `input_version`, `last_error_category`, `heartbeat_at`, the usual timestamps, and `provider`, `model`, `usage`, `cost_usd` for AI jobs.

- **Idempotency:**
  - Media jobs use the key `{type}:{sha256}:{input_version}`.
  - AI jobs use `draft:{trip_id}:{hash of approved inputs}:{prompt_version}`.
  - When a retry or double-click hits the existing row, the existing job is returned. No duplicate paid call is made.
- **Retryable errors:** timeout, 429, 5xx, file lock.
- **Permanent errors:** unsupported or corrupt file, 4xx validation, refusal, spend cap reached.
- **Cancellation:** queued jobs are cancelled immediately. Running AI jobs abort the request with an AbortController and are marked `cancelled`, and the result is discarded.
- **Reconciliation** (`npm run reconcile`): lists files that have no DB row and DB rows whose file is missing. It reports only and never deletes automatically.
- **Pipeline:** upload → validate → write to `tmp` → fsync → atomic rename into `originals` → mark the asset `stored` → queue `extract_metadata` and then `make_derivatives`. AI is never part of this pipeline. It only starts when the owner clicks it.

## 6. Media / privacy / AI threat sketch

| Threat | Control |
|---|---|
| Malformed or malicious upload (polyglot, huge dimensions, zip bomb) | Check magic bytes (not the extension). Accept JPEG/PNG only. 25 MB per file. Pixel limit (e.g. 100 MP) enforced in the image library. Re-encode derivatives so they're never served raw from user bytes |
| Path traversal through filenames | Storage paths come from the checksum. The original filename is stored only as data |
| Device on the LAN loads `/media/...` | Media is served only through an auth-checked route. No static serving. Nothing private goes in `public/` |
| Session theft over plain LAN HTTP | HTTP-only, SameSite=Strict cookie. Short expiry. Logout revokes the session. LAN HTTPS (mkcert) evaluated in M2 |
| Brute-force login on the LAN | Rate limit plus lockout backoff. Argon2/bcrypt hash |
| GPS or home location leaks in exports | Strip all EXIF from exported derivatives by default. Private destinations are excluded. The preview lists exactly what goes into the package |
| Private data sent to the cloud | Send a resized derivative with no EXIF, plus approved fields only. The owner sees the exact payload and approves it. A global "cloud AI off" switch |
| Prompt injection from notes, image text or EXIF | Put inputs in delimited data blocks. The model has no tools and no write access. Output is schema-validated and saved only as a draft that a human edits |
| AI invents a place, date or access status | The prompt forbids unsupported facts. The output lists the facts it used by id. A deterministic check flags names or dates that aren't in the inputs. Eval set |
| Secrets or private content in logs | Log ids and categories only, never notes, prompts, image bytes or keys. `.env` is gitignored |
| Backups leak or go stale | Backups go to the owner's drive. Retention is N copies. Restore is drilled each milestone |
| Runaway AI cost | Hard monthly cap (default $2) checked in code before each call. Usage and cost recorded per job |
| Local Ollama fails (later) and silently uses the cloud | No automatic fallback. Provider is an explicit setting |
| Claude Code sees private media | Real photos live in `XRFieldbookData`, outside the repo. Test fixtures are sanitized images. **Before real photos are imported (M4):** Read/Bash deny rules in `.claude/settings.json` for `XRFieldbookData` and the editing drive (owner wants this hard block) |

## 7. Prioritized risks

| # | Risk | Prob. | Impact | Mitigation | Tested in |
|---|---|---|---|---|---|
| 1 | Losing original photos (bug, disk failure) | Med | High | Originals are write-once. Backup + restore drill. Reconcile script | M4, M6 |
| 2 | Scope creep toward the full creator studio before v1 works | High | Med | PHILOSOPHY.md separates vision from v1. STATUS gate per milestone | every PR |
| 3 | Owner new to backend, so concepts don't stick | High | Med | Quiz + visual + one safe hands-on fix per phase | every milestone |
| 4 | GPS or home location leaks through export or AI | Med | High | Strip by default. Private flag. Payload preview. Tests on the exported bytes | M5, M6 |
| 5 | AI draft states false facts | High | Med | Grounding contract, unsupported-claim check, eval set, human edit | M5 |
| 6 | Unauthorized LAN access to media | Low | High | Server-side auth on every route. Negative tests without a cookie | M2 |
| 7 | Windows-specific breakage (file locks, paths, firewall) | Med | Med | Atomic rename with retry. Use `path` APIs. CI on windows-latest too | M2, M4 |
| 8 | AI cost over $5 | Low | Low | Hard cap in code. Haiku-class model | M5 |
| 9 | Laptop asleep, so the phone can't reach the app | High | Low | Accepted for v1. Hosting revisited later | — |
