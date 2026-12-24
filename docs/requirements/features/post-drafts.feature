# Status: draft
# Epic: none
# Visual: yes (new drafts page, "Write posts" on the trip page, "Write it" on checklist uploads)
# Labels: needs-approval, visual-change, sensitive-change
# Out of scope: posting anything, deleting drafts, a button to copy a finished post (Phase 5)
# Sensitive (DEVOPS.md list): database change (three new tables), AI input, two new packages
# Branch: feature/phase-4-drafts
# Files: src/lib/drafts/, src/app/trips/[id]/drafts/, src/app/actions.ts, docs/style-guide.md, drizzle/0008_ai_drafts.sql
# From: the owner's master plan, Phase 4, 2026-12-24
# Why: writing seven posts from one ride takes longer than the ride report did.
# Claude's calls: the trip's title, date, notes and towns are never sent, only what the plan lists. An answer for an older prompt has to be saved again.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Drafts for a trip's posts, with no paid AI
  As the rider with a trip to post about
  I want an AI to suggest wording from my own notes
  So that I start from a draft and not an empty box

  Scenario: Copy and paste
    Given a trip with a ride report
    When I copy the prompt to an AI chat and paste its answer back
    Then I get two drafts for that post, and the app itself sent nothing

  Scenario: See what the AI gets
    Given a trip with stops
    When I open the prompt
    Then I see all of it: my ride report, and public places with their research and source notes

  Scenario: Private stays private
    Given a private stop, or a ride report that names a private place or my home
    When the prompt is made
    Then the private stop isn't in it, and text that names one stops the prompt and says why

  Scenario: Facts that aren't mine
    Given an answer with a number, date or name that isn't in my notes
    When I save it
    Then the draft shows a warning that names it

  Scenario: My version is safe
    Given a draft I edited
    When I ask for more drafts
    Then my version is unchanged, the AI's first text is still there, and the new ones are added

  Scenario: An answer that makes no sense
    Given an answer that isn't in the right form
    When I press "Check and save"
    Then nothing is saved, I'm told why, and what I pasted is still there

# Test script
# 1, 4, 5, 6: automated, tests/e2e/drafts.spec.ts and tests/integration/drafts.test.tsx
# 2 and 3: automated, tests/integration/drafts.test.tsx (ten made-up trips)
