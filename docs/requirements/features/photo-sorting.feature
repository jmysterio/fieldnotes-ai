# Status: draft
# Epic: none
# Visual: yes (trip page)
# Labels: needs-approval, visual-change
# Out of scope: favorites (Phase 2), tags, search, drag to reorder, suggested stops
# Sensitive (DEVOPS.md list): deletes the app's own photo copies, after a confirm
# Branch: feature/phase-1-photos
# Files: src/app/actions.ts, src/app/trips/[id]/photos.tsx, src/app/trips/[id]/photo-controls.tsx
# From: the owner's master plan, Phase 1, 2026-12-24
# Why: a pile of photos is only useful once each one belongs somewhere.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Sort a trip's photos
  As the rider sorting photos after a trip
  I want to label them by stop, fix a wrong camera clock, and delete the bad ones
  So that each photo sits in the right place and order

  Scenario: Label photos with a stop
    Given a trip with a stop and photos
    When I tick photos and label them with the stop
    Then each ticked photo shows that stop

  Scenario: Remove a labeled stop
    Given photos labeled with a stop
    When I remove the stop from the trip
    Then the photos stay and say "Between stops"

  Scenario: Fix a wrong camera clock
    Given a photo from a camera whose clock was an hour behind
    When I tick it and set the clock fix to 60
    Then its time and place in the order change, and the camera's own time is still kept

  Scenario: Delete photos
    Given ticked photos
    When I confirm and press "Delete photos"
    Then the app's copies are gone and no other file is touched

# Test script
# 1. Label photos with a stop: automated, tests/e2e/photos.spec.ts and photos.test.ts "labels ticked photos with a stop..."
# 2. Remove a labeled stop: automated, same integration test
# 3. Fix a wrong camera clock: automated, photos.test.ts "the clock fix changes the order..." and photos.spec.ts
# 4. Delete photos: automated, photos.test.ts "deletes the ticked photos' copies only..." and photos.spec.ts
