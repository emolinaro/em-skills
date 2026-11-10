---
name: shared-code-audit
description: Use when recent work must be compared for shared-code extraction candidates - which duplicated blocks are worth extracting, with concrete reliability benefit and net code saved proven rather than DRY aesthetics; recommendations only, it never extracts, never edits, and never designs module interfaces (codebase-design).
---

# Shared-code audit

Compare existing duplication candidates and recommend which extractions are worth doing.
The deliverable is a ranked list of recommendations with evidence, never an extraction, never an edit.

Recommendations only.
This skill never extracts, never edits files, never opens issues or pull requests, and never runs the delivery gate.

## Mechanisms

The comparison runs on repository commands and files - reading recent history, comparing duplicated blocks, and tracing callers with read-only search commands.

One adapter exists for the open-work check: `gh-axi` owns forge operations and may read open and recently merged work, read-only.
Read its installed owner skill and command help before using it.
Preflight it, read-only:

```sh
command -v gh-axi && gh-axi --help >/dev/null 2>&1
```

When the preflight fails, fall back to open local branches and recent local merges, state the gap explicitly in the report - which forge work was not consulted - and report a candidate whose open-work status is still unknown as an unverified lead, never as a recommendation.
Never substitute another forge tool, never improvise network access, and never proceed as if the forge had been read.
Do not install, upgrade, or repair the mechanism here.

## Boundaries

This skill never designs interfaces or seams for a module; that is `codebase-design`.
It never reviews a diff for correctness and production risk; that is `code-review`.
It never audits the test suite for value; that is `test-audit`.
It never runs the delivery gate, pushes, or publishes; that belongs to the delivery owner.
It never allocates or administers a worktree; that lifecycle belongs to the installed worktree owner.

## Scope

Default to the preceding two weeks of history plus relevant current-branch work, or the window the caller names.
State the actual window, the observed tip, and the branch state reviewed.
Read the commits in the window, then follow strong candidates through their callers and any older authored files they duplicate.
Favor areas with active change and changes that delete more code than they add; recent activity breaks ties between comparable candidates but is never evidence of value by itself.

## Evidence bar

A candidate qualifies only with all of the following, each verified at the recorded revision:

- At least two verified, first-party authored caller locations, with functions and lines.
- Concrete reliability benefit: a named behavior that differs across the copies today, or a defect already fixed in one copy and still present in another.
- Net code saving: removed, added, and saved lines counted separately, including tests and integration, with moved code counted on both sides and overlapping removals not double-counted.
- The smallest helper and destination named, with the callers to migrate and an adoption sequence.

Similar names or formatting alone do not establish equivalent behavior; compare inputs, outputs, error handling, side effects, and dependencies before claiming two blocks are the same.
Generated and vendored copies do not qualify as callers and contribute no savings.
Two copies that differ only cosmetically, with no reliability benefit, is DRY aesthetics and is reported as not recommended.

## Check work already underway

Before recommending, check open and recently merged work covering the same code, so a recommendation is not work someone already did.
Read open pull requests and recently merged work through the `gh-axi` adapter; use the local-branch and local-merge fallback only when its preflight fails.
Set aside proposals already covered and name them separately; they do not count toward the recommendation list.

## Report

State the window, the observed tip, and the branch state reviewed.
Report, per candidate:

- File and line of each copy, verified at the recorded revision.
- Severity: high, medium, or low, from the reliability risk the duplication carries today.
- The claim or risk as written: the divergence or repeated-fix evidence, quoted.
- The reliability benefit and the net code accounting, marked as estimates where they are estimates.
- The smallest helper, its destination, and the migration sequence.
- The main risk or uncertainty: a concrete behavior that could differ after migration, or the blast radius of a shared failure - never "none".

Then rank the recommendations, explain why the others rank lower, and separately name any candidates rejected as DRY aesthetics, any work already underway, and any unverified lead whose open-work status remains unknown.
State the evidence limits: what was not read, what windows were truncated, and any coverage gap or forge gap.
When no candidate survives the evidence bar, say so and state the limits; a valid empty result beats an invented quota.

## Finished

This skill is finished when the report states the window, the observed tip, and the branch state reviewed, every reported candidate names its verified copies, severity, the claim or risk as written, reliability benefit, net code accounting, smallest helper, destination, migration sequence, and main risk that is never none, the recommendations are ranked with an explanation of why the others rank lower, rejected candidates, covered work, and unverified leads are named separately, evidence limits and any forge gap are stated, an empty result is stated with its limits, and the worktree is unchanged.
