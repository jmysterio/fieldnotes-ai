# Status: draft
# Epic: none
# Visual: yes (new Board page in the menu, export specs move onto it)
# Labels: needs-approval, visual-change
# Out of scope: dates and reminders, posting, more than one board
# Sensitive (DEVOPS.md list): none beyond trip-checklists.feature
# Branch: feature/phase-3-board
# Files: src/app/board/page.tsx, src/app/board/board.tsx, src/lib/board.ts, src/app/specs/page.tsx
# From: the owner's master plan, Phase 3, 2026-12-24
# Why: one look shows which trips still need work.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: A board of completed trips
  As the rider with several trips to post
  I want each trip in a column that shows how far along it is
  So that I can pick what to work on next

  Scenario: The checklist moves the card
    Given a completed trip
    When I tick its edits and then its uploads
    Then its card goes from Completed to Editing, Ready to post and Posted, and unticking moves it back

  Scenario: I move the card myself
    Given a trip in Completed
    When I drag its card to Posted, or pick Posted from "Move to"
    Then it stays there, no item is ticked, and the card says the checklist disagrees and how much is left

  Scenario: Back to automatic
    Given a card I moved myself
    When I pick "Automatic"
    Then the checklist decides its column again

  Scenario: On the phone
    Given the board on my phone
    When I open it
    Then I can read it and open a trip's checklist, but there are no controls to move cards

  Scenario: Export specs moved
    Given an old link to the export specs page
    When I open it
    Then I land on the board, where the specs are now

# Test script
# 1. The checklist moves the card: automated, tests/unit/board.test.ts and tests/e2e/board.spec.ts
# 2. I move the card myself: automated, tests/integration/board.test.tsx (select) and tests/e2e/board.spec.ts (drag)
# 3. Back to automatic: automated, tests/integration/board.test.tsx
# 4. On the phone: automated, tests/e2e/board.spec.ts at 393 px
# 5. Export specs moved: automated, tests/e2e/board.spec.ts
