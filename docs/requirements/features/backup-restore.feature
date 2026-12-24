# Status: draft
# Epic: none
# Visual: yes (one line under "Your data")
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: photo files, cloud copies, a scheduler (the Windows task already exists)
# Sensitive (DEVOPS.md list): replaces the whole database when the owner asks it to
# Branch: feature/phase-6-backups
# Files: scripts/backup.mts, scripts/restore.mts, scripts/pg-tools.mts, scripts/backup-files.mts, src/lib/backups.ts
# From: the owner's master plan, Phase 6, 2026-12-24
# Why: nightly backups existed, but restoring one was a hand-typed command, and nothing said when they stopped.
# Claude's calls: a backup counts as late after two days. The restore refuses while the app is running.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Know my backups work, and put one back safely
  As the owner of years of ride notes
  I want to see the last backup and restore one without fear
  So that a broken laptop doesn't cost me the journal

  Scenario: See the last backup
    Given a backup ran last night
    When I open Trips
    Then I see when it ran, or a warning if it's missing or over two days old

  Scenario: Restore one
    Given the app is stopped
    When I run the restore with a backup's name and type the database's name
    Then the current data is backed up first, and everything is exactly as it was in that backup

  Scenario: Change my mind
    Given a restore I regret
    When I restore the backup it made first
    Then I have my newer data back

  Scenario: Something is wrong
    Given a damaged file, a wrong name, or the app still running
    When I run the restore
    Then nothing changes and I'm told why

  Scenario: Choose where and how many
    Given BACKUP_DIR and BACKUP_KEEP are set
    When a backup runs
    Then it goes there and keeps that many, but never inside the app's folder

# Test script
# All: automated on Windows against the test database, tests/integration/restore.test.ts and tests/unit/backup-files.test.ts
# The restore tests are skipped on GitHub, which has no matching Postgres programs
# The live database has never been restored
