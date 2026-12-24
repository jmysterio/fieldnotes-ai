# Status: draft
# Epic: none
# Visual: yes (a switch and a send button on the drafts page, hidden until the owner sets it up)
# Labels: needs-approval, sensitive-change
# Out of scope: turning it on, a second AI service, retries
# Sensitive (DEVOPS.md list): money, AI input, outside service
# Branch: feature/phase-4-drafts
# Files: src/lib/drafts/index.ts, src/lib/drafts/anthropic.ts
# From: the owner's master plan, Phase 4, 2026-12-24
# Why: one tap would beat copy and paste, if the owner ever decides it's worth paying for.
# Definition of done: see "Definition of done" in agents/solution-architect.md (Agent Hub)

Feature: Ask a paid AI for drafts, off until the owner sets it up
  As the owner who wants no surprise bills
  I want paid AI to stay off, with a hard monthly cap
  So that it can never cost more than I chose

  Scenario: Off by default
    Given any of the five AI values isn't set, or AI is switched off
    When I open a drafts page
    Then it says "AI is off" and nothing can be sent

  Scenario: The cap
    Given a request whose highest possible price would pass this month's cap
    When I press send
    Then nothing is sent and I'm told why

  Scenario: A double tap
    Given I press send twice
    When both arrive
    Then the AI is asked once

  Scenario: It fails
    Given the AI service is down or slow
    When I press send
    Then I'm told there are no new drafts, no other AI is tried, and copy and paste still works

# Test script
# All: automated with a stand-in for the AI, tests/integration/drafts.test.tsx and tests/unit/anthropic.test.ts
# A real paid call / manual: never made. Needs the owner's OK and a cap set with the AI service too
