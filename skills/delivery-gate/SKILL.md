---
name: delivery-gate
description: Use when the human explicitly authorizes installed no-mistakes to gate a committed feature branch and perform its configured publication steps; do not trigger from a request to review, validate locally, or prepare work.
---

# Delivery gate

no-mistakes is the sole delivery-gate owner in this environment.
Use the independently installed command and its installed skill body as-is.
Never vendor, fork, patch, pin, copy, or reimplement its review, test, documentation, lint, push, pull-request, or CI state machine.

## Authorization boundary

Run the gate only after an explicit human request such as:

```text
Run no-mistakes on this committed feature branch and publish it if the gates pass.
```

A request to review, test, validate, ship locally, or prepare a branch does not authorize the gate because the configured workflow may push and create a pull request.

No check may be skipped or waived without an explicit human word approving that exact exception.
Never merge manually or through the gate.
Merge and deploy are separate decisions.

## Preconditions

Confirm:

- The work is committed on a non-default feature branch.
- The working tree and exact head are understood.
- The repository is initialized for no-mistakes.
- The user's full intent, constraints, exclusions, and decisions are available.
- No active run already owns the branch state.

Read the currently installed no-mistakes skill and command help before driving it.
Do not assume features from a newer upstream revision are installed.

## Invoke the installed tool

Use the agent interface documented by the installed version:

```sh
no-mistakes axi
no-mistakes axi run --help
no-mistakes axi run --intent "<the user's complete intent>"
```

Pass the user's goal and constraints as intent, not a summary of files changed.
Follow every returned gate and outcome through the installed no-mistakes instructions.

While a run is active, do not bypass its custody by manually editing findings, pushing, opening a pull request, aborting to fix outside the run, or starting a competing delivery flow.

## Shared daemon boundary

The daemon serves multiple workspaces.
Never stop, restart, update, or otherwise administer it.

If the gate appears unavailable, inspect read-only status with the installed commands.
If the daemon socket refuses connections or is missing, report the exact error to the supervisor or human rather than attempting recovery.
A slow drive call is not itself permission to restart anything.

## Outcome

Report the final outcome, exact head, validation evidence, publication result, unresolved findings, and every approved exception.
Do not claim delivery succeeded until the installed gate returns its terminal success outcome.

## Finished

This skill is finished when the authorized installed run reaches a terminal outcome, its custody was preserved, no unapproved waiver or manual merge occurred, and the human receives an exact evidence-backed report.
