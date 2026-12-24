# Status: draft
# Epic: none
# Visual: yes (photo details)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: storing the photo's full raw EXIF block; sending any photo location to AI, maps or exports
# Sensitive (DEVOPS.md list): database change; stores exact locations
# Branch: feature/photo-location-data
# Files: src/lib/db/schema.ts, the photo upload code from Phase 1
# From: the owner, 2026-12-24: leave photo GPS and raw EXIF out of the photo phase, and write the story for the backlog
# Why: I think this is for placing photos on a map and suggesting which stop a photo belongs to.
# Open question for the owner: how should the app know a photo was taken near home without storing where home is? Until that has an answer, this can't be built safely.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Photo location data
  As the rider sorting photos after a trip
  I want to choose to keep where a photo was taken
  So that the app can suggest the stop it belongs to

  Scenario: Locations are off unless I turn them on
    Given I have not turned photo locations on
    When I upload a photo that has GPS in it
    Then the app saves no location for that photo

  Scenario: Keep a location when I ask for it
    Given I have turned photo locations on
    When I upload a photo that has GPS in it
    Then the photo's details say a location is saved, and I can remove it

  Scenario: A saved location never leaves the app
    Given a photo with a saved location
    When I export my data, make an AI draft or open a map
    Then the location is in none of them

# Test script
# 1. Locations are off: automated test "Locations are off unless I turn them on"
# 2. Keep a location: automated test "Keep a location when I ask for it"
# 3. Never leaves the app: automated test "A saved location never leaves the app"
