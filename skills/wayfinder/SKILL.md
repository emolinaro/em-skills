---
name: wayfinder
description: Use when work is larger than one agent session can hold and the route to the destination is not yet known, so it must be planned as a map of decision tickets resolved one at a time until the way is clear; do not use to slice a decided specification into implementation tasks (write-plan) or to run one autonomous loop to a stop condition (goal-loop).
---

# Wayfinder

This skill owns work too large for one session whose route is not yet known.
Its deliverable is a shared map of decision tickets, not implementation slices and not a run.
Each ticket is one unknown that blocks the route; resolving tickets one per session clears the way until the remaining path is plain enough to plan and execute.

If the specification is already decided and merely needs slicing, that is `write-plan`.
If the work fits one session or a known route exists, no map is needed.

## The map

A local Markdown file is the default home for the map.

Each map records:

- **Destination.** The outcome the work exists to produce, stated so a stranger could check it.
- **Open decision tickets.** Each names one unknown, why it blocks the route, and what evidence would resolve it.
- **Resolved tickets.** Each records the decision, the evidence, and the date, so a later session trusts rather than re-derives.
- **Cleared region.** What is now known-good and must not be reopened without cause.
- **Route notes.** The current best understanding of the path from here to the destination.

Writing to a remote tracker is optional and requires explicit approval; the local map is the source of truth either way.
When a task touches backlog state, name the backlog owner (tasks-axi) rather than re-deriving it here.

## Ticket discipline

- One decision ticket per session. A session may draft new tickets from what it learned, but it resolves exactly one.
- A ticket's resolution must be verifiable: evidence, a passing check, or a named demonstration - not a persuasive paragraph.
- Resolve tickets in route order: the ticket whose answer changes the most other tickets comes first.
- A ticket that turns out to hide a product decision (whether something is worth building, and for whom) is not this skill's to answer: route it to the product decision and record that routing on the map.
- A ticket that hides requirement ambiguity goes to the requirement owners, not to a guess.
- Never widen a ticket into a redesign of already-cleared ground. Reopening a resolved ticket requires stating what evidence changed.

## Session protocol

1. Read the map first; trust its resolved tickets.
2. Pick exactly one open ticket, the one that most unblocks the route.
3. Resolve it with verifiable evidence, however long that takes inside the session.
4. Update the map: the resolution, any new tickets discovered, and the changed route notes.
5. Stop. Do not resolve a second ticket in the same session; fatigue and lost context make the second resolution the weak one.

Handoff between sessions is the map itself: a fresh session reads the map, not a transcript.

## Exit condition

The map is finished when the remaining route is clear: every blocking unknown is resolved, the destination is reachable by ordinary planning, and no open ticket would change the shape of the work.
At that point hand off to `write-plan` to slice the now-known route into an implementation plan, and record the handoff on the map.
A map that never exits has become a habit; the exit condition is the point.

## Boundaries

This skill does not execute work, run loops, slice implementations, or make product decisions.
One autonomous run to a verifiable stop condition belongs to `goal-loop`, not to a decision map.
A decided spec that fits a plan belongs to `write-plan`.
This skill never delegates from a worker identity, allocates worktrees, or runs delivery machinery.

## Finished

This skill is finished when a session resolved exactly one ticket with recorded evidence, the map reflects the new state, and either the next ticket is named for the next session or the exit condition is met and the handoff to planning is recorded.
