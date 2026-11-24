# ADR-0002: SQLite instead of PostgreSQL for v1

**Status:** Proposed · 2026-11-24. **This differs from the spec's "PostgreSQL preferred".** Owner to confirm.

## Context
There is one user and one local machine. Docker and Postgres aren't installed. The owner has no backend experience. Backup and restore must be simple enough to drill each milestone.

## Decision
Use SQLite (one file, WAL mode) through Drizzle ORM. The jobs table lives in the same file.

## Alternatives
- **PostgreSQL (native install or Docker).** Industry standard, good portfolio signal, and it has pgvector for later RAG. Rejected for v1: it needs a service to install, run and upgrade on Windows, backup needs `pg_dump`/`pg_restore`, and its concurrency features go unused with one user.
- **IndexedDB in the browser (the Kaizen approach).** Rejected: photos and the worker need a server process, and data would live only on the phone.

## Consequences
- No database to install. Backup = stop the app (or use `VACUUM INTO`) and copy one file. Tests can use a throwaway file per run.
- Only one writer at a time. Fine for one user plus one worker.
- Moving to Postgres later (for hosting or pgvector) is a Drizzle dialect change plus a data copy, so keep SQL portable and avoid SQLite-only features.
- If the owner wants Postgres experience now, swap this decision before M2. Nothing else in the architecture changes.
