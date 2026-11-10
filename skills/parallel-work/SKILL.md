---
name: parallel-work
description: Use when a handful of independent work items must run side by side and then be reconciled into one result - independence checking, fan-out, and reconciliation; do not use for ordered work with blocking dependencies (execute-task-graph), for planning the work (write-plan), or to authorize delegation from a worker identity.
---

# Parallel work

This skill owns the independence judgement: deciding that items can truly run side by side, fanning them out, and reconciling what comes back.
It does not own ordered execution - a ready frontier of blocking dependencies belongs to `execute-task-graph` - and it does not own planning.

## The independence test

Fan out only items that pass all of these:

1. **No shared state.** No two items write the same file, table, record, or resource; outputs never collide.
2. **No ordering.** No item consumes another's output; if A must finish before B can start, that is a blocking edge and this is the wrong skill.
3. **No shared context.** Each item can be understood alone, from its own brief, without seeing the others' progress.
4. **Independent verification.** Each item has its own check that can pass or fail without any other item.

If any test fails, the items are not independent: sequence them, or split the shared part out first and parallelize the rest.
Re-check independence against the real plan rather than its description; descriptions say "independent" more often than files do.

## Brief construction

Each item gets a self-contained brief:

- The exact scope: one problem domain, one file set, one bounded change.
- The goal, as an observable outcome.
- Constraints: what not to touch, what must not change.
- The item's own validation and the expected pass output.
- The expected return: a short summary of what was found or changed.

A brief that needs "and see the other items" is not self-contained; it has failed the independence test in disguise.

## Fan-out

Dispatch all independent briefs together so they genuinely run concurrently; issuing them one per turn is sequencing with extra steps.

A worker identity never delegates on its own authority.
Delegation requires an explicitly authorized agent-dispatch tool and the supervising authority's contract; without one, fall back to running the items inline, one at a time, keeping each brief as the scope definition - inline execution with parallel-shaped scopes is a legitimate outcome, not a failure.
Never allocate, return, or administer worktrees to create parallelism; isolated-checkout lifecycle belongs to treehouse and the supervising authority.

## Reconciliation

When the items return:

1. Read every summary before integrating anything.
2. Verify each item against its own validation; a summary is a claim, not evidence.
3. Check for cross-item conflicts: overlapping files, contradictory assumptions, duplicated work.
4. Run the whole-suite validation once after integration, not per item as they land.
5. Report what ran, what each returned, what conflicted, and what the integration check showed.

A silent merge of parallel results without the integration check is the failure this skill exists to prevent.

## Boundaries

Ordered graphs with blocking edges belong to `execute-task-graph`; each description names the other as its nearest exclusion.
Planning belongs to `write-plan`; the delivery gate belongs to `delivery-gate`; merge and publication decisions stay with the human.
This skill never runs the gate-and-publish workflow and never merges.

## Finished

This skill is finished when every item passed the independence test, each ran with its own brief and validation, conflicts were resolved explicitly, the integrated whole passed its full validation, and the reconciliation is reported.
