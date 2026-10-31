---
name: prototype
description: Use when a throwaway artifact can answer whether a logic or state model feels right or what a user interface should look like; do not use for production implementation.
---

# Prototype

A prototype is throwaway code that answers one design question.
The question determines the artifact.

## Choose the branch

For logic, workflow, or state-model uncertainty, read [references/logic.md](references/logic.md).
Build an inspectable demo that drives hard-to-reason-about transitions.

For visual or interaction uncertainty, read [references/ui.md](references/ui.md).
Build several meaningfully different variants that can be compared in one place.

If the question is genuinely ambiguous, ask one focused question.
If the user is unavailable, infer the branch from the surrounding work and state the assumption in the prototype.

## Shared rules

1. Put the question and throwaway status at the top of the artifact.
2. Keep it trivial to start through the project's existing task runner or a single self-contained file.
3. Keep state in memory unless persistence itself is the question.
4. Skip production abstractions, broad error handling, migrations, and unrelated polish.
5. Make the relevant state and transitions visible after every action.
6. Use only safe local or scratch data unless the user explicitly authorizes another target.
7. Do not push, publish, deploy, or create a pull request for the prototype without explicit approval.

TDD does not apply to the throwaway artifact itself.
It applies to production code created from the validated decision.

## Close the question

Run the prototype with the stakeholder or against the stated evaluation criteria.
Record the question, observed evidence, verdict, and remaining uncertainty.
Carry only the validated decision into production work.

Before deleting, archiving, or moving the prototype, obtain any required human approval and preserve evidence in the authorized task artifact.

## Finished

This skill is finished when the prototype answers its one question, the verdict is recorded, production work remains separate, and disposal or publication follows an explicit decision.
