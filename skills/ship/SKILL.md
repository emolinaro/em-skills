---
name: ship
description: Use when asked to prepare completed local work through formatter, lint, test, documentation, and advisory-review preflight while stopping before push or pull-request creation; do not use for gate-and-publish authorization.
---

# Ship preflight

This skill prepares local work for delivery.
It is not the delivery gate and it never merges.

## 1. Fix the scope

Inspect branch, status, comparison base, commits, and working-tree changes.
Use local Git for local state and `gh-axi` for any read-only forge inspection needed by the task; read its installed owner skill and command help.
Preserve unrelated user work and generated files.
Confirm the intended requirements and repository instructions.

If the change is incomplete, return to implementation rather than presenting a partial preflight as ready.

## 2. Run local gates

Use the repository's configured commands in this order when applicable:

1. Formatter or format check.
2. Linter and static analysis.
3. Targeted tests for fast feedback.
4. Full relevant test suite.
5. Build or type check.
6. Repository-level validation command.

Fix failures that are within the authorized task, then rerun the affected command and the complete gate set.
Report unrelated failures by name rather than hiding them.

Never weaken, skip, narrow, or waive a check merely to pass preflight.
A check waiver requires an explicit human word approving that exact waiver.

## 3. Documentation gate

Compare changed behavior, setup, configuration, public interfaces, and errors with maintained documentation.
Update documentation only when the original task authorizes completing the change.

Do not manually edit generated documentation, generated release notes, or `CHANGELOG.md` when project instructions mark them generated or prohibit edits.
Do not invent release, version, or deployment work that was not requested.

## 4. Advisory review gate

Run the read-only `code-review` workflow over the complete branch diff.
Resolve accepted findings through the normal implementation and verification loop.
Re-review the resulting complete diff.

This local review does not replace the installed delivery gate.

## 5. Stop boundary

Report:

- The exact head and working-tree state.
- Commands run and their outcomes.
- Documentation decisions.
- Review findings and resolutions.
- Remaining blockers or decisions.

Stop before any push, pull-request creation, merge, deploy, destructive action, or publication.

If the work is committed on a feature branch and the human explicitly authorizes running the gate-and-publish workflow, hand off to `delivery-gate`.
Do not reproduce the no-mistakes workflow inside this skill.

## Finished

This skill is finished when all applicable local gates are freshly green, the complete diff has been reviewed, documentation is current, and the next publication action is waiting behind its explicit authorization boundary.
