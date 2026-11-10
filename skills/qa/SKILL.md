---
name: qa
description: Use when a feature or bug must be exercised through the closest end-user surface with reproducible visual, console, network, or command evidence; default to report mode unless fixes are explicitly requested.
---

# QA

Default mode is `report`.
Use `fix` mode only when the user explicitly asks you to fix defects found during QA.

## Choose the surface

Drive the product the way the user does:

- Browser through `chrome-devtools-axi` for web flows; use `browser-control` for its task boundaries and retained evidence.
- Real device or simulator for device behavior.
- CLI process for command-line behavior.
- Public API client for API contracts.
- Job, worker, or webhook harness for asynchronous behavior.

Do not replace an available end-user path with source inspection or a narrow unit test.
Use safe test data and obtain approval before destructive, paid, production, or externally visible actions.
This skill never designs a paid evaluation or its budget; that is `eval-plan`, which plans the measurement while this skill exercises the system.

## Establish a baseline

Read the relevant product and repository instructions.
Record version, environment, account state, viewport or device, data setup, and exact start condition.

Walk the happy path once, then cover permissions, empty states, invalid input, loading, cancellation, retry, navigation, and recovery that are relevant to the feature.

For every defect, preserve:

- Exact reproduction steps.
- Expected and actual behavior.
- Screenshot or screen recording when visual evidence matters.
- Console output and stack traces.
- Relevant request, response, status, and timing details.
- Reproduction frequency and environmental qualifiers.

Inspect the whole visible surface carefully.
Report obvious spacing, alignment, hierarchy, clipping, focus, responsive, accessibility, and state-transition defects even when they sit near the original scope.

## Report mode

Do not edit files.
Rank findings by user impact and confidence.
Each finding must contain the reproduction, evidence, impact, and likely ownership area.
Separate confirmed defects from questions and environmental blockers.

## Fix mode

Reproduce each issue before editing.
Use `diagnose-bug` when the cause is not already demonstrated.
Use `test-driven-development` for production behavior changes.

After each fix:

1. Rerun the exact reproduction.
2. Capture after evidence from the same state and viewport.
3. Inspect console and network for silent regressions.
4. Run the relevant automated checks.
5. Exercise the adjacent happy and failure paths.

Do not broaden fix authorization into push, pull-request, merge, deploy, destructive action, or check-waiver authorization.

## Report format

Lead with the tested surface and mode.
List findings in severity order with evidence.
Then list passed scenarios, environmental limits, changes made in fix mode, and exact verification commands.

## Finished

In report mode, this skill is finished when the closest user surface is exercised, evidence is preserved, and the worktree is unchanged.
In fix mode, it is finished when each reproduced defect passes on the original surface, adjacent paths remain healthy, and automated checks confirm the result.
