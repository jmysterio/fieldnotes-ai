# Status: draft
# Epic: none
# Visual: yes (new timeline page, a button on the trip page)
# Labels: needs-approval, visual-change
# Out of scope: the publishing board (Phase 3), maps, editing on the timeline, guessing when a stop was visited
# Sensitive (DEVOPS.md list): none
# Branch: feature/phase-2-timeline
# Files: src/app/trips/[id]/timeline/page.tsx, src/app/photo.tsx, src/lib/photos/index.ts
# From: the owner's master plan, Phase 2, 2026-12-24
# Why: the trip page is for planning. This is the page to read back after the ride.
# Claude's calls: photos with no stop go in one "Between stops" group after the stops, because placing them between two stops would be a guess.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Read a trip back as a timeline
  As the rider after a trip
  I want one page with the ride's story, stops and photos in order
  So that I can relive the ride without the planning controls in the way

  Scenario: Read the trip in order
    Given a trip with stops, notes, a ride report and photos
    When I open its timeline
    Then I see the ride report, then each stop in order with its town, notes, research, sources and own photos

  Scenario: Photos in the order they were taken
    Given a stop with photos, one with a clock fix and one with no time
    When I open the timeline
    Then the photos follow their fixed times, and the one with no time comes last and says so

  Scenario: Photos that belong to no stop
    Given a trip with photos not labeled with a stop
    When I open the timeline
    Then they appear under "Between stops", with no place made up for them

  Scenario: The photo folder is unplugged
    Given the photo folder can't be reached
    When I open the timeline
    Then the words are all there and each photo says it is unavailable

# Test script
# 1. Read the trip in order: automated, tests/e2e/timeline.spec.ts (desktop and phone)
# 2. Photos in the order they were taken: automated, tests/integration/timeline.test.tsx
# 3. Photos that belong to no stop: automated, tests/integration/timeline.test.tsx
# 4. The photo folder is unplugged: automated, tests/integration/timeline.test.tsx
