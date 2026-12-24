# Status: draft
# Epic: none
# Visual: yes (messages, and the wording under the route link and private place boxes)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: spotting coordinates, abbreviations, or what is behind a shortened link; words already saved before this
# Sensitive (DEVOPS.md list): privacy rules for the export and every save
# Branch: feature/phase-0-foundation
# Files: src/lib/home-guard.ts, src/app/actions.ts, src/app/api/export/route.ts, src/app/keep-form.tsx
# From: the owner's master plan, section 6 and Phase 0 (docs/plans/master-plan.md), 2026-12-24
# Why: the owner's home must never be stored, exported or sent anywhere.
# Claude's calls: private place names are allowed in journal text but not in route links or the download; the download stops, and names the page to fix, instead of quietly cutting text.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Home guard
  As the owner of a private journal
  I want the app to refuse my home details and keep private places from leaving it
  So that a slip of mine doesn't end up in a file, a map or a post

  Scenario: Refuse a route link that names home or a private place
    Given a trip with a saved route link
    When I save a route link that contains a word on my home list or a private place's name
    Then nothing is saved, I see a warning that doesn't repeat the word, and what I typed is still in the form

  Scenario: Refuse home words in journal text
    Given a word on my home list
    When I save it in any trip, stop, destination or source text
    Then nothing is saved and I see a warning that doesn't repeat the word

  Scenario: Stop a download that would leak a private place
    Given a ride report that names a private place
    When I press "Download my data"
    Then no file downloads and I land on the page that needs fixing

  Scenario: Leave route links and private places out of the download
    Given trips with route links and a private place
    When I press "Download my data"
    Then the file has no route links and nothing about the private place

# Test script
# 1. Refuse a route link: automated, tests/integration/trip-actions.test.ts "refuses a route link that names home or a private place..." and tests/e2e/trips.spec.ts
# 2. Refuse home words: automated, trip-actions.test.ts "are never saved, whichever form they come from"
# 3. Stop a download: automated, tests/integration/export-route.test.ts "downloads nothing when the owner's own text names a private place..."
# 4. Leave out: automated, export-route.test.ts "downloads trips, stops, shots, destinations and sources..."
