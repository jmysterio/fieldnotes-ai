# ADR-0002: PostgreSQL as the database

**Status:** Accepted · 2026-11-24 (owner chose PostgreSQL over the SQLite recommendation)

## Context
There is one user on one local machine, and the budget is $0. The owner wants a database that grows with the long-term creator-studio vision and teaches industry-standard skills. Docker isn't installed.

## Decision
Use PostgreSQL, installed natively on Windows as a local service (free, open source, no account needed), through Drizzle ORM. The jobs table lives in the same database. Data files go under `%USERPROFILE%\XRFieldbookData\pg\` or the installer default. Tests use a separate `fieldbook_test` database.

## Alternatives
- **SQLite (one file).** The simplest to run, and backup is a file copy. Rejected by the owner: it's less room to grow, it has no pgvector for later semantic search, and Postgres is the skill employers ask for.
- **Postgres in Docker.** Easy to reset, but it adds Docker Desktop (WSL2 and a heavy install) on top. That can be revisited later.
- **Hosted Postgres (Neon/Supabase free tier).** Puts private trip data on a third party, which conflicts with ADR-0001.

## Consequences
- A Windows service has to be running, but it starts automatically at boot.
- Backup uses `pg_dump` and restore uses `pg_restore`, practiced in the restore drill.
- Workers can claim jobs safely with `SELECT ... FOR UPDATE SKIP LOCKED`.
- pgvector is available for M8 semantic search without switching databases, and moving to a hosted Postgres later is a connection-string change.
- The installer step happens at the start of M2. Claude will ask before installing anything.
