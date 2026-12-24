# Status: draft
# Epic: none
# Visual: yes (trip page and Trips list)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: iPhone upload design, HEIC, storing GPS or raw EXIF, keeping originals
# Sensitive (DEVOPS.md list): database change (three new tables), file uploads, one new direct dependency (sharp)
# Branch: feature/phase-1-photos
# Files: src/lib/photos/, src/app/api/trips/[id]/photos/route.ts, src/app/api/photos/[id]/[size]/route.ts, src/app/trips/[id]/photos.tsx, drizzle/0005_photos.sql, scripts/check-photos.mts
# From: the owner's master plan, section 7 and Phase 1, and the owner's answers of 2026-12-24
# Why: photos are half of what the journal is for.
# Claude's calls: the same file is skipped on every trip; a 20 GB limit.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Add photos to a trip
  As the rider back from a trip
  I want to add my photos to it
  So that the journal shows the ride, without filling my laptop or saving where I was

  Scenario: Add several photos
    Given a trip
    When I choose several photos
    Then each one shows its own result and the grid shows them in the order they were taken

  Scenario: Location never comes along
    Given a photo with GPS in it
    When I add it
    Then neither the saved copies nor the database hold a location

  Scenario: A file that can't be used
    Given a file that is too big, damaged, or not a JPEG or PNG
    When I choose it
    Then it says why, and nothing of it is kept

  Scenario: The same photo again
    Given a photo that is already in the app
    When I choose it again
    Then it says it was skipped

  Scenario: The photo folder is unplugged
    Given the photo folder can't be reached
    When I open the trip
    Then the page says so, the rest of the trip works, and nothing is saved somewhere else

# Test script
# 1. Add several photos: automated, tests/e2e/photos.spec.ts (desktop and phone)
# 2. Location never comes along: automated, tests/integration/photos.test.ts "keeps two small copies with no metadata..."
# 3. A file that can't be used: automated, photos.test.ts "goes by the file's bytes..." and "refuses a file over 25 MB..."
# 4. The same photo again: automated, photos.test.ts "says when a photo is already saved..." and photos.spec.ts
# 5. The photo folder is unplugged: saving and deleting automated in photos.test.ts "photo folder not there"; the message on the page / manual: rename the folder, open a trip -> expect the message
