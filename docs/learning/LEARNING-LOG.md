# Learning log

Newest first. Each phase gets the date, what was built, quiz result, the hands-on fix, and one thing that clicked. Full quiz questions and answers are in [QUIZ-ANSWERS.md](QUIZ-ANSWERS.md).

## 2026-11-24 — Milestone 2: Walking skeleton
- **Built:** owner login, sessions in PostgreSQL, protected home page, health/me routes, Vitest + Playwright + CI. Verified on the iPhone over home Wi-Fi.
- **Concepts introduced:** password hashing (scrypt), session tokens stored as hashes, cookie flags (HttpOnly, SameSite), sliding expiry, login lockout, Origin check against cross-site form posts.
- **Quiz:** about 2.5 of 5. Q2 (30-day expiry) was right. Q1 had the right idea, but the password hash lives in `.env`, and the DB holds only session-token hashes. Q4 was half right: logout deletes the DB row. Missed Q3 (lockout already exists) and Q5 (Origin check + SameSite). All taught after.
- **Hands-on:** done (PR 4, CI green). The owner reworded the wrong-password message and updated the browser test to match. Lesson along the way: tests run against the built app, so rebuild after every code change.
- **Clicked:** _(owner fills in)_

## 2026-11-24 — Milestone 0–1: Architecture discovery
- **Built:** docs only (architecture, 3 ADRs, philosophy, project rules).
- **Concepts introduced:** trust boundaries, immutable originals, idempotency keys, facts vs AI observations, local-first vs hosted.
- **Quiz:** 3 of 5 solid. Missed the idempotency question (taught after). Owner proposed the photo → stop labeling rule (added to ARCHITECTURE §3).
- **Decision:** owner chose PostgreSQL over SQLite (ADR-0002).
- **Hands-on:** none this phase (no code yet)
- **Clicked:** _(owner fills in)_
