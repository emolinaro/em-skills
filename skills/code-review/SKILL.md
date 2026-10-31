---
name: code-review
description: Use when asked to inspect a diff, branch, or work in progress for correctness and production risk without changing it; do not use for an authorized gate-and-publish run.
---

# Code review

Review is read-only by default.
Do not edit files, commit, push, open a pull request, or invoke the delivery gate unless the user separately authorizes that action.

## Establish the review contract

Identify:

- The exact comparison base and reviewed head or working-tree state.
- The specification, issue, acceptance criteria, and explicit exclusions.
- Repository instructions and coding standards.
- Generated files and areas outside scope.

Inspect the complete diff and the surrounding code needed to understand its behavior.
Do not review only the most recent commit when the request covers the branch.

## Axis 1: standards

Check whether the change follows the repository's documented architecture, naming, error handling, compatibility, test, and documentation rules.
Distinguish an actual project rule from a personal preference.
Do not report formatter-owned trivia unless it reveals a functional or maintainability problem.

## Axis 2: specification

Trace each requirement to implementation and evidence.
Look for missing behavior, unrequested behavior, weakened constraints, and edge cases implied by the product contract.
Tests are evidence only when they execute observable behavior and can fail for the defect they claim to cover.

## Production-risk pass

Review specifically for:

- Trust-boundary mistakes, authorization gaps, secret exposure, and unsafe input handling.
- Data loss, destructive defaults, irreversible migrations, and incomplete rollback paths.
- Conditional side effects, duplicate execution, retries, idempotency, and partial failure.
- Concurrency, ordering, stale state, caching, and timing assumptions.
- Compatibility across supported versions, platforms, and stored data.
- Migration safety, backfills, schema transitions, and mixed-version operation.
- Gate weakening, skipped checks, hidden failure paths, and tests that assert implementation text.
- User-visible errors, accessibility, performance, and operational observability.

Search for callers and neighboring invariants rather than reasoning from the changed file alone.
Run read-only tests or diagnostics when they materially confirm a finding, but do not mutate the worktree.

## Finding standard

Report only actionable findings supported by evidence.
Each finding must include:

- Severity: blocking, high, medium, or low.
- Location: file and narrow line or symbol.
- Condition: the input, state, or sequence that triggers the problem.
- Impact: what fails for a user or operator.
- Evidence: code path, test, command output, or contract.
- Repair direction: the smallest outcome that would resolve it, without implementing it.

If evidence is incomplete, label the item as a question and state what would resolve it.
Do not inflate severity or bury the verdict.

## Report

Lead with findings in severity order.
Then list open questions, followed by a short standards/spec coverage summary and the validation that was run.
If there are no findings, say so and name any residual risk or untested surface.

When fixes are requested later, use `receiving-code-review` to evaluate and apply the feedback.
Once work is committed on a feature branch and the human explicitly authorizes the gate-and-publish operation, hand off to `delivery-gate` and installed no-mistakes.
A request to review or validate alone is not that authorization.

## Finished

This skill is finished when the entire requested change is examined on both axes, production risks are checked, every finding is evidence-backed, and the worktree remains unchanged.
