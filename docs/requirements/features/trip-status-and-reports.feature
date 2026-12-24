# Status: draft
# Epic: none
# Visual: yes (trip and destination pages)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: the content board itself (Phase 3), photos (Phase 1), the timeline (Phase 2)
# Sensitive (DEVOPS.md list): database change (new columns on trips and destinations, new settings table)
# Branch: feature/phase-0-foundation
# Files: src/app/actions.ts, src/app/trips/[id]/page.tsx, src/app/destinations/[id]/page.tsx, src/lib/db/schema.ts, drizzle/0004_trip_fields_settings.sql
# From: the owner's master plan, Phase 0 (docs/plans/master-plan.md), 2026-12-24
# Why: later phases need to know which rides happened and what the owner wrote about them.
# Claude's calls: 20,000 character limit on both texts; a refused save keeps what was typed.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Trip status, ride reports and research
  As the rider who keeps the journal
  I want to mark a trip completed, write up the ride, and keep research on each place
  So that the journal holds what happened, not only the plan

  Scenario: Mark a trip completed
    Given a planned trip
    When I press "Mark completed"
    Then the trip page says "Completed" and the button says "Mark planned"

  Scenario: Go back to planned without losing the board stage
    Given a completed trip whose board stage has moved on to editing
    When I press "Mark planned" or "Mark completed" again
    Then the board stage is still editing

  Scenario: Save a ride report
    Given a trip
    When I type a ride report and press "Save trip"
    Then it is still there after I reload the page

  Scenario: Save research on a destination
    Given a destination
    When I type research and press "Save destination"
    Then it is still there after I reload the page

# Test script
# 1. Mark a trip completed: automated, tests/e2e/trips.spec.ts
# 2. Go back to planned: automated, tests/integration/trip-actions.test.ts "marks a trip completed and planned again, keeping a later board stage"
# 3. Save a ride report: automated, tests/e2e/trips.spec.ts and trip-actions.test.ts "saves a ride report and clears it..."
# 4. Save research: automated, trip-actions.test.ts "saves research on a destination and clears it"
