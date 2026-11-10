---
name: write-plan
description: Use when a decided specification must be turned into an ordered implementation plan of vertical tracer-bullet slices with blocking edges and exact per-slice validation; do not use to record the requirement itself (write-spec), to re-decide or clarify requirements (design-intake), or to map work whose route is still unknown across sessions.
---

# Write plan

This skill owns the implementation plan: the ordered, verifiable path from a decided specification to finished work.
It consumes a spec whose requirements are decided; it never re-decides them.
If the requirement itself is still ambiguous, stop and send the work to `design-intake` and `write-spec`.

If the work is so large or unknown that a single session cannot hold it and the route is not yet clear, that is not a plan problem: `wayfinder` owns the multi-session decision map, and this skill takes over once the route is known.

## Plan shape

1. **Destination.** One line stating what is true when the plan is finished, copied from the spec's decided requirement.
2. **Global constraints.** Project-wide rules from the spec - version floors, dependency limits, naming, platform requirements - stated once, with exact values. Every slice implicitly includes them.
3. **Slices.** An ordered list of vertical tracer-bullet slices. Each slice runs a thin path from user-visible behavior to the change that produces it, not a horizontal layer.
4. **Blocking edges.** For each slice, exactly which slices must finish before it can start, and what it produces that later slices consume - names, signatures, formats. Slices with no edges between them are independent and may run in parallel (see `parallel-work`).
5. **Per-slice validation.** The exact command or check that proves the slice, with the output that means pass. A slice whose validation cannot be named is not ready to be planned.

## Slicing rules

- A slice is the smallest unit that carries its own validation and is worth a fresh review. Fold setup, scaffolding, and configuration into the slice that needs them.
- The first slice should already work end to end at small scale; each later slice extends a running path rather than building a wide base that integrates only at the end.
- Prefer fewer, deeper slices over many thin ones; a plan of fifty tasks is usually a task list wearing a plan's clothes.
- Name every interface a slice produces for its successors; an implementer who sees only one slice must be able to work from the plan alone.
- Do not embed full code by default. Record the decision - the name, signature, format, or value - and leave the body to implementation. Code appears only where the plan itself fixes exact copy or an algorithm the interfaces do not determine.
- A wide refactor is sequenced expand-contract: first slices that add the new shape beside the old, then slices that move behavior across, then the slice that removes the old shape.

## Checks a plan must survive

Before presenting the plan, verify it against these; a failure is a defect in the plan:

- **Coverage:** every requirement in the spec is implemented by some slice; nothing in the plan implements a requirement the spec refuses.
- **Ordering:** every edge is real - removing it should break something. A cycle or a redundant edge is a finding.
- **Validation:** every slice's validation would actually fail if that slice were skipped or wrong; a check that cannot turn red proves nothing.
- **Failure modes:** for each new path or integration, one realistic failure is named and a slice covers its handling and observability. A silent failure with no test and no error path is a critical gap.
- **Architecture:** the slices respect existing module boundaries and seams; if the plan must introduce a new seam, the plan says so and the slice that establishes it comes first.
- **Proportion:** a plan several times longer than the spec it implements has written the program instead of planning it; replace bodies with decisions.

## Boundaries

This skill does not record requirements (write-spec), interview ambiguity (design-intake), execute the plan (execute-task-graph, parallel-work), or run the delivery gate (delivery-gate).
Executing the graph belongs to `execute-task-graph`; genuinely independent side-by-side work belongs to `parallel-work`.
Isolated checkouts belong to the worktree owner (treehouse), not to this skill.

## Finished

This skill is finished when every requirement maps to a slice, every slice has blocking edges and an exact validation that can fail, every produced interface is named, the failure-mode and architecture checks pass, and the plan is short enough to hold at once.
