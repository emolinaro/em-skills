---
name: test-audit
description: Use when the existing test suite must be judged for value - finding low-value, duplicate, or tautological tests and the test-only code they keep alive, with evidence cards per candidate; report-only, deleting tests and the test-only production code they unlock in a batch the caller approves one at a time is the only edit path, rewrite and extend are recommendations to the owning test author, and it never writes tests (test-driven-development), never drives the product surface for behavior evidence (qa), and never checks a specific completion claim (verify-completion).
---

# Test audit

Judge whether existing tests earn their keep, and which test-only code they keep alive.
The deliverable is an evidence-backed report of retirement candidates and retained tests, not a deletion and not a rewrite.

Report-only until the caller explicitly authorizes a deletion batch.
Deleting tests and the test-only production code they unlock is the only edit path, authorized batch by batch; this skill never writes or rewrites tests.
This skill never commits, never pushes, never opens a pull request, and never runs the delivery gate.

## Mechanisms

No external mechanism required; the audit runs on repository commands and files - reading tests, tracing callers, and running the repository's own read-only search and history commands.
No preflight is needed.
Detect the repository's test runner from its own manifest or task configuration - package script, Makefile target, or equivalent - before proposing a batch, and name it in the validation field.
When the runner is used to validate a batch, run it only after that batch is explicitly approved, and never edit files while a runner is executing.

## Boundaries

This skill never writes behavior through red-green; that is `test-driven-development`, which creates tests while this skill judges existing ones.
It never drives the product surface for behavior evidence; that is `qa`.
It never designs or preregisters a paid evaluation; that is `eval-plan`.
It never checks a specific completion claim; that is `verify-completion`.
It never reviews a diff for correctness and production risk; that is `code-review`.
It never runs the delivery gate, pushes, or publishes; that belongs to the delivery owner.
It never allocates or administers a worktree; that lifecycle belongs to the installed worktree owner.

## Scope

Determine scope first: the paths given, or the whole repository; a change-based scope limits candidates to tests touched since a named reference.
Count the in-scope test files and state the scope in the report.
Optimize for confidence, not deletion count: a few well-evidenced candidates beat a large speculative list, and zero candidates is a valid result.

## Low-value catalog

Shortlist mechanically before deep reading:

- Assertion-free coverage probes that execute code without verifying behavior.
- Self-comparisons and identity copies expected against themselves.
- Copied fixtures, inventories, or export lists that restate the source.
- Exact source, import, or string greps that are not a declared contract.
- Private predicate or call-shape tests duplicated at a real boundary.
- Duplicate invocations of the same contract.
- Per-caller replays of a shared helper's tests.
- Tests whose only purpose is keeping a test-only export, global, or wrapper alive.
- Production code whose only callers are tests and that no package entrypoint reaches.

A shortlist line is a lead, not a verdict; a source grep may be the declared contract the retention bar keeps.
A test carrying an explicit keep marker is never a candidate; record it as suppressed with its reason.

## Retention bar

Keep a test that independently enforces a public API, protocol, configuration, migration, storage, security, platform, default, or architecture contract.
An export reachable from a package entrypoint - `package.json` `exports` or `main`, or an index re-export - is public API even with no in-repo caller: never retire its test on caller search alone.
Static or slow is not a reason to delete.
Call order counts when order is observable; source inspection counts when it is the cheapest independent guard.

## Evidence card

Read each candidate completely, with its production owner, its callers, and overlapping tests, before any verdict.
Every retirement candidate carries a complete evidence card:

- Test: the file and name.
- Detects: the specific behavior or invariant it protects.
- Non-test callers: the result of searching for production callers of any test-only code it keeps alive.
- Entrypoint reachability: whether `package.json` `exports` or `main`, an index re-export, or another package entrypoint reaches that code, with the file and line checked.
- Search command: the exact command run, with exclusions.
- Stronger proof: the overlapping test that already covers the behavior, or why none is needed.
- History: why the test exists, from repository history.
- Unlocks: the test-only code its retirement would remove.
- Validation: the detected command that proves the suite still passes after removal.

An incomplete card means the candidate is not ready; report it as such rather than guessing.
Verdicts: retire or retain.
A rewrite at the owning boundary or an extension into an existing table or fixture is a recommendation handed to the owning test author, not a verdict this skill applies.

## Report

Lead with the scope and the in-scope test-file count.
Report, per candidate, grouped by owning boundary:

- File and line of the test.
- Severity: high, medium, or low, from the risk of leaving the test as it is - a false pass over a live contract is high, duplicated maintenance is medium, cosmetic cost is low.
- The claim or risk as written: what the test asserts it protects versus what it actually protects.
- The evidence card and, when complete, the retire-or-retain verdict with any rewrite or extend recommendation handed to the owning test author; when incomplete, a not-ready report naming the missing card fields and no verdict.
- The test-only production code it keeps alive, with its callers and entrypoint reachability.
- Production and test lines each batch would remove, counted separately; a batch that would need production growth is stated with its reason and handed to the owning author or a separate authorized task as a recommendation, never applied by this skill.

Then list retained false positives and why they stay, suppressed tests with their reasons, and the validation commands to run per batch.
Ask for approval one batch at a time; each approved batch is a separate task with its own review.
When a batch is approved, apply only its deletions, remove the obsolete test-only code they unlock, and run the detected validation.
The batch is complete only when that validation passes; on failure or when no runner can run, restore the batch exactly, report it as not applied with the exact failure, and leave the worktree otherwise unchanged.
Report the exact line counts removed.

## Finished

This skill is finished when the report states the scope and in-scope test-file count, and every in-scope candidate is reported grouped by owning boundary with the file and line of the test, a severity, the claim or risk as written, and the test-only production code it keeps alive with its callers and entrypoint reachability, and is either complete with a complete evidence card, a retire-or-retain verdict, and any rewrite or extend recommendation, or not ready with the missing card fields named and no verdict.
It is also finished when retained false positives and suppressed tests are listed with reasons, every batch proposal names its separate production and test removed line counts, hands any growth-bearing batch to the owning author or a separate authorized task as a recommendation outside this skill, and names its detected validation commands to run per batch, with each batch proposed and approved one at a time as a separate task with its own review.
It is finished when every approved batch is either applied with validation passed and its exact removed line count reported, or restored and reported as not applied with the exact failure, and the worktree stays unchanged unless a deletion batch was explicitly approved and validated.
