# Status: draft
# Epic: none
# Visual: yes (new checklist page, a button on the trip page)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: editing the default list in the app, uploading files, posting to any platform
# Sensitive (DEVOPS.md list): database change (two new tables)
# Branch: feature/phase-3-board
# Files: src/lib/board.ts, src/app/trips/[id]/checklist/page.tsx, src/app/actions.ts, drizzle/0007_board.sql
# From: the owner's master plan, Phase 3, 2026-12-24
# Why: after a ride there are eleven things to make and post, and it's easy to lose track.
# Claude's calls: a trip's list is made once, the first time it's completed, so items you remove never come back. On a phone, adding and removing items and file locations are hidden.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: A checklist for each completed trip
  As the rider turning a trip into posts
  I want a list of the edits and uploads for that trip
  So that I know what's left

  Scenario: Complete a trip
    Given a planned trip
    When I mark it completed
    Then it has the four edits and seven uploads, and completing it again adds nothing

  Scenario: Uploads wait for the edits
    Given a trip with an edit still to do
    When I open its checklist
    Then the uploads aren't listed until every edit is done or skipped

  Scenario: Skipped is not the same as done
    Given an item I skipped
    When I look at the list
    Then it says "Skipped", counts as finished, and "Undo" puts it back

  Scenario: Make the list fit the trip
    Given a completed trip
    When I add my own item and remove one I don't need
    Then only that trip's list changes, and the removed item stays gone

  Scenario: Save where a post lives
    Given an upload
    When I save its link
    Then it opens and can be shared, and a link that isn't https is refused

# Test script
# 1-5: automated, tests/integration/board.test.tsx. 1, 2 and 5 also in tests/e2e/board.spec.ts
# Sharing with the iPhone share sheet / manual: open a checklist on the iPhone, press Share -> expect the share sheet
