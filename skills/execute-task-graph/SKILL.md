---
name: execute-task-graph
description: Use when an ordered plan's task graph must be executed - ready-frontier scheduling, a fresh context per task, integration, and review closeout; do not use for independent side-by-side items with no blocking edges (parallel-work), for a single autonomous loop to a stop condition (goal-loop), or for the delivery gate (delivery-gate).
---

# Execute task graph

This skill owns execution of a plan's task graph: taking the ordered slices and blocking edges from `write-plan` and driving them to done.
A task that is not yet unblocked by its edges is not ready; a task whose dependencies are met sits on the ready frontier and is taken in order.
It consumes the graph; it never re-derives the ordering and never re-plans the work.

## Frontier scheduling

1. Read the graph: every task, its blocking edges, its validation, and the interfaces it consumes and produces.
2. Compute the ready frontier: tasks whose dependencies have all completed.
3. Take tasks from the frontier in plan order. Never start a task whose edge has not cleared, and never skip the frontier because a blocked task looks more interesting.
4. On completion, release the tasks the finished one unblocks, and recompute the frontier.
5. A task that fails its validation blocks its descendants: stop the branch, resolve the failure, and rerun the validation before releasing anything downstream.

If several frontier tasks are genuinely independent, `parallel-work` owns the fan-out judgement for them; this skill never widens its own frontier into concurrency.

## Per-task execution

A fresh context per task: each task is done with only its own brief, its named interfaces, and its validation - not the accumulated history of earlier tasks.
The plan carries the shared decisions; the implementer carries the task.

- Re-read the task's validation before starting; know what red looks like before writing.
- Implement the task's scope and nothing else: no drive-by fixes, no widening, no deferred polish inside a task that does not own it.
- Run the task's exact validation. A softened, narrowed, or substituted check is a defect in the execution, not a judgment call.
- Record the outcome: what was done, what the validation showed, and anything the next task must know.

## Integration

Tasks that produce interfaces for their successors are checked where the interface is consumed, not only where it is produced.
When the final task closes, run the plan's whole-surface validation once, end to end: the destination check from the plan, not the sum of per-task checks.
The integration step is where the per-task green lights are proven to compose.

## Review closeout

Close each task with review before moving to its successors:

- The task's own validation passed freshly, not remembered.
- The diff matches the task's scope; anything extra is either reverted or recorded as a finding.
- Findings from review are fixed within the task that owns them, never rolled into the next task's scope.

When all tasks close, the graph is finished when the plan's destination check passes and no task remains open, blocked, or silently skipped.

## Fleet boundaries

This skill never allocates, returns, or administers worktrees; isolated-checkout lifecycle belongs to treehouse and the supervising authority, and work happens only in the assigned checkout.
It never delegates from a worker identity, never runs the delivery gate, never pushes, never opens a pull request, and never merges; the gate-and-publish workflow belongs to `delivery-gate` under its own explicit authorization.
When the graph is complete, report the finished state and stop at that boundary.
A single autonomous loop to a metric or stop condition belongs to `goal-loop`, not to a graph consumer.

## Finished

This skill is finished when every task in the graph is closed with fresh validation, the frontier was never violated, the plan's destination check passes end to end, and the closeout report names what ran, what was found, and what remains.
