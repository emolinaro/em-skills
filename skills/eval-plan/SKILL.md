---
name: eval-plan
description: Use when a paid evaluation must be designed and preregistered before any money is spent - bars, arms, decoys, stop rules first, then a zero-cost dry run, an approval with a stated pilot cap before any paid call, a three-item priced pilot, and a second approval before the full run; it never spends before an approval and never runs the full paid evaluation; not for judging existing tests (test-audit), driving a product surface for evidence (qa), recording a decided requirement (write-spec), or turning a specification into slices (write-plan).
---

# Eval plan

Stand between an evaluation idea and the first priced call: preregister what counts and stops the run, prove pipeline and decoys at zero cost, then gate pilot and full run on two human approvals, each stating its cap.
It never spends before an approval, never spends past the approved cap, and never approves its own spend.

## Mechanisms

Spend awareness: `quota-axi` owns quota reads, including at both asks, and the preflight before any spend-aware step.
Read its installed owner skill and command help before using it.
Preflight it, read-only:

```sh
command -v quota-axi && quota-axi --help >/dev/null 2>&1
```

When the preflight fails, stop, name the missing mechanism, and report the gap.
Never substitute another quota tool, estimate spend without it, or assume quota state.
Do not install, upgrade, or repair it here.

Paid provider commands belong to the project's own harness; this skill never embeds a vendor command line, never calls a provider directly, and hands the caller the command the project runs, named by its manifest.
The dry run uses the project's stub or free mode, never a paid call.

## Boundaries

It never judges the value of existing tests; that is `test-audit`.
It never drives a product surface for behavior evidence; that is `qa`, which exercises rather than measures.
It never records a decided requirement as a specification; that is `write-spec`.
It never turns a decided specification into implementation slices; that is `write-plan`.
It never runs the delivery gate or publishes; that belongs to the delivery owner.
It never runs a worktree lifecycle; that belongs to the installed worktree owner.

## Step 1: preregistration

Write the preregistration before anything runs.
Every section is required; comments do not count:

- Bars: one line per metric - name, pass bar, direction, miss consequence.
- Arms: one line per arm - the model or product variant, its settings, full-run item count, and per-item cost with its basis.
- Decoys: inputs the scorer must reject or score low; how many and what a pass proves.
- Stop rules: the spend cap, the pilot cap, a bar missed on the pilot, a decoy at or above its bar, a scorer below its bar, budget exhaustion.
- Concurrency: the exact number of calls the harness keeps in flight, where it reads that number, and why; one when it names no setting.
- Held-out exposure: every held-out set the plan touches, with prior exposure named.

Frozen from the pilot approval: a change to a bar, arm, decoy, stop rule, recorded concurrency or retry limit, or held-out exposure needs a new preregistration and ask.
A named held-out set is never read, quoted, or summarized here; the dry run reads development items.

## Step 2: zero-cost dry run

Run the pipeline over real development items in stub or free mode.
Checklist, each item pass or fixed before continuing:

- Price basis: every arm carries a per-item estimate with its basis.
- Output budget: the declared output budget is stated and its floor named.
- Retry behavior: the exact retry behavior and a finite retry limit for this evaluation are written, not assumed.
- Concurrency: observed at zero cost, the harness reads the named setting or runs one call at a time, and the observed value is recorded equal to the preregistered count.
- Decoys: every preregistered decoy is scored through the same scorer path in the stub or free mode, its score and the scorer's result against its bar recorded, and none at or above its bar; or zero-cost scoring is unavailable, recorded as a deferral to the priced pilot.
- Reservation fit: the recorded concurrency times the largest single item, priced, fits under the spend cap.

A failing item ends the dry run with it named; the pilot starts on nothing but a pass.

## Step 3: pilot approval

Read current quota state through `quota-axi` and record it as its own item before the ask.
Present, in this order: the preregistration, the dry-run result, the quota state as read, the pilot cap, the worst-case pilot spend - three items per arm at the written retry limit, plus the preregistered decoys at that limit when zero-cost scoring is unavailable, plus the recorded concurrency, at the highest per-item cost - the stop rules, and the harness command the pilot would execute.
Then ask one question: approve at that cap, reduce it, or stop here.

No paid call runs before a recorded yes; both approvals are human decisions, never this skill's to make, infer from silence, or record.
A reduced cap is the approved cap; an answer to stop spends nothing and leaves the dry run as the record.

## Step 4: priced pilot

Three items per arm, settled against actual usage, spent only through the project's harness under the approved cap.
Deferred decoys are scored here, priced inside the approved cap and spend table, with three real items per arm unchanged.

Before each pilot call and the full-run ask, refresh the quota state.
A pilot item whose quota read fails or shows no runway is not run; the pilot stops, reports the failed or blocked read with its quota evidence, records the spend so far, and nothing further runs.

Each attempt is settled with its actual cost from the provider's usage field, or marked unknown when seat-metered or not usage-reported; unknown charges stay visible in every spend table.
The spend table carries, per arm and total: spent, unknown charges, the recorded concurrency, and the worst case - projection plus concurrency times the highest per-item cost.
The projection states mean cost per item, the projection to the recorded full-run count, and a labeled estimate as its error band.
A pilot call whose cost, the recorded concurrency times the highest per-item cost, the spend so far, and unknown charges at the highest per-item cost would together exceed the approved pilot cap is not made; the pilot stops there and reports that cap as the stop rule that fired.

Stop and report, without the full-run approval, when the pilot missed a preregistered bar, a decoy scored at or above its bar, the scorer fell below its bar, the budget is exhausted, or the projection exceeds the spend cap.

## Step 5: the full-run approval ask

Present, in this order: the projection, the spend table, the quota state as read, the pilot's per-bar results, each decoy score and verdict, the stop rules, and the harness command the full run would execute.
Then ask one question: approve at the projected cost, reduce it, or stop and keep the pilot results.

An approval covers only the run as priced; the freeze rule binds any later change.
When the answer is to stop, the pilot results stand as the record and nothing further runs.

## Report

The report names the path that ended the run - a failed preflight, a dry-run stop, a caller decline, a failed or blocked quota read, a stop rule, or a completed pilot - and records its evidence: the missing mechanism or failing item on an early stop; the preregistration, dry-run result, and stop rules when they exist; where recorded, the quota state, the spend table with concurrency, unknown charges, and worst case, the projection with its error band, the per-bar results, and every decoy score and verdict with the scorer result against its bar; the failed or blocked read's evidence; the stop rule and the spend so far; and every ask's outcome the caller's answer.
No approval is asked for a step never reached, and any remaining gap is named.

## Finished

This skill is finished when the run ended on one of these paths, reported:

- The quota preflight failed, the mechanism named and nothing spent.
- The dry run stopped, the failing item named.
- The caller stopped at the pilot approval, nothing spent.
- A quota read failed or showed no runway, its evidence and the spend so far recorded.
- A stop rule fired, the rule named, every paid call under the approved cap and the spend so far recorded.
- The pilot completed with six sections present, the dry run passed, three items per arm settled or marked unknown, decoy scores, verdict, and scorer result recorded, the spend table recorded, and the full-run ask as Step 5 requires, the answer recorded.

No path approves spend on its own, spends past an approved cap, or proceeds past a failed preflight.
