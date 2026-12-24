# Status: draft
# Epic: none
# Visual: yes (new download page, a copy button on each draft, a second button under "Your data")
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: posting anything, sizing photos for each app, loading an export back in
# Sensitive (DEVOPS.md list): private data leaving the app, one new package (fflate)
# Branch: feature/phase-5-exports
# Files: src/lib/zip.ts, src/lib/photos/share.ts, src/app/trips/[id]/download/, src/app/api/export/route.ts, docs/export-format.md
# From: the owner's master plan, Phase 5, 2026-12-24
# Why: a finished post has to get out of the app, and the owner's data must never be stuck in it.
# Claude's calls: favorites are ticked to start with. Photos are named by stop, never by the camera's file name.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Take a post, its photos, or everything out of the app
  As the rider with a post ready to go
  I want its text and photos in one step
  So that I can post it from any app

  Scenario: Copy the text
    Given a draft I edited and saved
    When I press "Copy saved text"
    Then my version is copied, or the AI's if I never changed it

  Scenario: Pick photos
    Given a trip with photos
    When I open "Download photos"
    Then I see each one with its name in the ZIP, and my favorites are ticked

  Scenario: Get the ZIP
    Given ticked photos
    When I download them
    Then they're named by stop and hold no location or camera data

  Scenario: Private stays private
    Given photos at a private place, or text that names one
    When I copy or download
    Then the photos are left out, and the text can't be copied until I fix it

  Scenario: Remove a private stop that has photos
    Given a private stop with photos
    When I remove the stop
    Then it stays, and I'm told to delete or relabel its photos first

  Scenario: Everything, in a known layout
    Given my trips
    When I download my data, with or without photos
    Then the file says which version of the layout it uses, and private things aren't in it

  Scenario: A photo file is missing
    Given the drive is unplugged
    When I download photos
    Then nothing downloads and I'm told why

# Test script
# 1 to 3: automated, tests/e2e/downloads.spec.ts and tests/integration/zip.test.tsx
# 4 to 7: automated, tests/integration/zip.test.tsx, drafts.test.tsx and export-route.test.ts
# 3 / iPhone: open the ZIP in Files and save a photo to Photos / it posts
