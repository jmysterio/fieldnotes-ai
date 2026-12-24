# Status: draft
# Epic: none
# Visual: yes (timeline, destination page, Trips list cover)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: albums, ratings, a favorites-only page
# Sensitive (DEVOPS.md list): database change (one new column on photos, off by default)
# Branch: feature/phase-2-timeline
# Files: src/app/actions.ts, src/app/destinations/[id]/page.tsx, src/app/page.tsx, drizzle/0006_photo_favorite.sql
# From: the owner's master plan, section 7.5 and Phase 2, 2026-12-24
# Why: a few photos matter most, and a place I ride to often has a history.
# Claude's calls: a trip's first favorite becomes its cover picture; a visit shows its first six photos, then a link to the rest.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Favorite photos and a place's visits
  As the rider looking back
  I want to mark my best photos and see every visit to a place
  So that I can find the good ones and see how a place changed

  Scenario: Mark a favorite
    Given a photo on the timeline
    When I press "Favorite"
    Then it stays marked after a reload, and pressing it again clears it

  Scenario: A favorite is the cover
    Given a trip with a favorite photo that wasn't added first
    When I open the Trips list
    Then the favorite is that trip's picture

  Scenario: One place on two trips
    Given a destination that is a stop on two trips, with photos on each
    When I open the destination
    Then each visit shows only its own photos, with a link to that stop on the trip's timeline

# Test script
# 1. Mark a favorite: automated, tests/e2e/timeline.spec.ts and tests/integration/timeline.test.tsx
# 2. A favorite is the cover: automated, tests/integration/timeline.test.tsx
# 3. One place on two trips: automated, tests/integration/timeline.test.tsx
