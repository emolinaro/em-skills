---
name: goal-loop
description: Use when the user asks for a persistent autonomous goal loop with a verifiable stop condition, monitoring, or troubleshooting; do not use for vague exploration or an ordinary one-turn task.
---

# Goal loop

A goal loop persists through plan, act, test, review, and iteration until a verifiable stop condition, a user pause, or a runtime budget limit.

Before giving commands, inspect the installed agent's help, exposed goal tools, and current limits.
Do not transfer lifecycle semantics between runtimes.

## Good fit

Use a goal for repeated work with a measurable finish, such as a passing migration suite, target coverage, a bounded evaluation score, or a green build.

Do not use a goal for vague improvement, exploratory research, production credentials, destructive shared-infrastructure work, or work whose key decision belongs to a human.

## Required contract

Every goal needs:

1. One objective stated as a concrete outcome.
2. Constraints naming what must not change.
3. Exact validation commands.
4. A verifiable stop condition or a precise escalation condition.

Also name the files to read first, progress checkpoints, and prohibited reward hacking.

When drafting a goal prompt, use this shape:

```markdown
**Objective:** <one concrete outcome>
**Read first:** <files, issue, or plan>
**Constraints:** <public contracts, files, dependencies, and scope that must not change>
**Validate:** <checks during work and the final acceptance command>
**Checkpoints:** <what progress to record>
**Stop when:** <verifiable success>, or when <specific human decision is required>
```

Add these constraints when relevant:

- Do not delete, skip, weaken, or narrow tests to make the goal pass.
- Do not refactor unrelated code or add dependencies.
- Do not create or change an ADR without explicit approval.
- Pause before any push, pull request, merge, deploy, destructive action, or check waiver.

## Starting a goal

Create or start a goal only when the user explicitly asks.
Confirm the working directory, runtime, version, objective, constraints, validation, and stop condition first.
Use the runtime's supported goal interface rather than inventing commands.

## Monitoring and correction

Inspect status through the runtime's supported interface and give concise progress updates.
For minor drift, restate the violated constraint and verify the next action changes.
For a loose objective, pause through the supported control, tighten the contract, and resume only when the new condition is testable.
For unsafe or broad drift, stop, inspect the diff, preserve unrelated work, and ask for direction.

Never use a blanket reset or cleanup to undo a goal run.

## Finished

This skill is finished when the contract is explicit, the runtime behavior is verified, the loop stops for the documented reason, and the final result is independently checked before any completion claim.
