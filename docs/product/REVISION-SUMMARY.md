# Revision Summary — Project Plan v2

This revision incorporates the user's architecture-review notes and the naming discussion.

## Major changes

1. Replaced the oversized first-release vision with one end-to-end promise: save destinations and a trip plan, attach selected photos and notes, generate an editable grounded draft, and export a privacy-checked package.
2. Explicitly deferred turn-by-turn navigation, safety advice, RAW/video processing, direct publishing, autonomous campaigns, public portfolio, analytics, multi-tenancy, offline sync, mandatory RAG, MCP, multi-agent orchestration, and Hermes.
3. Added an early deployment/storage decision and small deployment experiment before serious uploads.
4. Added durable background jobs, idempotency, retry classification, cancellation, stale-job recovery, and reconciliation.
5. Added media preservation invariants, upload edge cases, original/derivative separation, metadata correction handling, and recovery requirements.
6. Converted privacy intent into enforceable data classes and controls: private originals, AI-approved derivatives/metadata, and export-approved assets; GPS excluded from exports by default; no silent cloud fallback.
7. Moved authentication and server-side authorization into the walking skeleton, before real private media is uploaded.
8. Distinguished recorded metadata, user assertions, external evidence, AI observations, and generated prose.
9. Replaced a generic AI-provider abstraction with task-specific typed contracts and explicit failure behavior.
10. Moved AI evaluation and prompt-injection testing to the first AI feature, with a 20–30-example starting evaluation set and a held-out set.
11. Made RAG, MCP, agents, Hermes, and multi-agent orchestration conditional learning extensions rather than MVP prerequisites.
12. Replaced the original week-based schedule with dependency-based milestones and demonstrable learning evidence.
13. Added operational acceptance criteria for backup/restore, migration recovery, missing-file detection, observability, cost/storage alerts, secret rotation, and data portability.
14. Required a prediction, independent modification, deliberate failure, diagnosis, alternative design, and documented limitation for each meaningful milestone.
15. Corrected the certification section: the notes identify four Anthropic role-based credentials, not three; certification remains an appendix to the learning plan rather than a driver of product scope.
16. Proposed **XR Fieldbook** as the application's working title and **XploreR150** as a creator-handle candidate. An online preliminary scan found an existing XploreR app/service in a closely overlapping exploration/discovery category, so exact `XploreR` is not recommended as the app name without clearance.

## What remains open

- User's OS, CPU, RAM, GPU/VRAM, and available disk.
- Current experience with Next.js/React, TypeScript depth, PostgreSQL, Docker, and hosting.
- Desired first-use date and weekly study time.
- Acceptable monthly cloud/AI budget.
- Expected media collection size and upload batch size.
- Whether mobile means responsive-only, remote access, or offline capability.
- Initial local-only versus hosted operation.
- Chosen authentication approach, hosting provider, storage target, and job implementation.
- Final product name, domain, and social handle availability/clearance.
