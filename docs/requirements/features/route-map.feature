# Status: draft
# Epic: none
# Visual: yes (new Map panel on the trip page)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: distances, times, changing the route on the map
# Sensitive (DEVOPS.md list): stops leave the app for Google, outside service
# Branch: feature/phase-7-route-map
# Files: src/lib/route-map.ts, src/app/trips/[id]/map.tsx, src/app/trips/[id]/page.tsx
# From: the owner's master plan, Phase 7, 2026-12-24
# Why: a list of names doesn't show whether the order makes sense on the road.
# Claude's calls: the map loads only when asked, so opening a trip tells Google nothing. A stop with no town or coordinates is skipped, because a name alone could be anywhere.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: See a trip's route on a map without giving away home
  As the rider planning a day out
  I want my public stops on a map
  So that I can see if the order makes sense

  Scenario: Show the map
    Given the map is set up and a trip has two or more public stops
    When I press "Show the map"
    Then I see the route from the public starting point through my stops, in order

  Scenario: Nothing is sent until I ask
    Given a trip with a map
    When I only open the trip
    Then Google gets nothing

  Scenario: Private stays private
    Given a private stop, or a stop that names a private place or my home
    When the map is made
    Then the private stop isn't in it, and a name that gives one away means no map

  Scenario: No map
    Given no key, no starting point, no signal, or fewer than two usable stops
    When I open the trip
    Then I see my public stops as a list, and "Open route" still works

  Scenario: Too many stops
    Given more stops than Google takes
    When I open the trip
    Then I'm told how many the map skips

# Test script
# All: automated with a pretend Google, tests/integration/route-map.test.tsx and tests/e2e/map.spec.ts
# 1 / real map: needs the owner's key / the route is drawn on the iPhone and starts at the public starting point
