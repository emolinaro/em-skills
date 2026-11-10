---
name: eval-plan
description: Use when a paid evaluation must be designed and preregistered before any money is spent - bars, arms, decoys, and stop rules written down first, then a zero-cost dry run, then a human approval that states the pilot cap and its worst-case spend before any paid call, then a three-item priced pilot, then a second approval before the full run; it never spends before an approval and never runs the full paid evaluation itself; not for judging the value of existing tests (test-audit), not for driving a product surface for behavior evidence (qa), not for recording a decided requirement (write-spec), and not for turning a decided specification into implementation slices (write-plan).
---

# Eval plan

Stand between an evaluation idea and the first priced call: preregister what counts and what stops the run, prove the pipeline at zero cost, then gate the pilot and the full run on two human approvals, each stating the most it may cost.
The deliverable is the record of what ran, never a completed paid evaluation.

This skill plans a measurement and its budget.
It never spends before an approval, never spends past the approved cap, and never approves its own spend.

## Mechanisms

Spend awareness: `quota-axi` owns quota reads and the preflight before any spend-aware step.
Read its installed owner skill and command help before using it.
Preflight it, read-only:

```sh
command -v quota-axi && quota-axi --help >/dev/null 2>&1
```

When the preflight fails, stop, name the missing mechanism, and report the gap.
Never substitute another quota tool, never estimate spend without it, and never proceed as if quota state were known.
Do not install, upgrade, or repair the mechanism here.

Provider commands that make paid calls belong to the project's own evaluation harness; this skill never embeds one vendor's command line, never calls a provider directly, and hands the caller the exact command the project already runs, named by the project's own manifest.
The dry run uses the project's stub or free mode, never a paid call.

## Boundaries

This skill never judges the value of existing tests; that is `test-audit`.
It never drives a product surface for behavior evidence; that is `qa`, which exercises a system while this skill measures one.
It never records a decided requirement as a specification; that is `write-spec`.
It never turns a decided specification into implementation slices; that is `write-plan`.
It never runs the delivery gate, pushes, or publishes; that belongs to the delivery owner.
It never allocates or administers a worktree; that lifecycle belongs to the installed worktree owner.

## Step 1: preregistration

Write the preregistration before anything runs.
Every section is required and guidance comments do not count as content:

- Bars: one line per metric - name, pass bar, direction, and what a miss means for the decision.
- Arms: one line per arm - the model or product variant under measurement, its settings, and its estimated per-item cost with the estimate's basis.
- Decoys: inputs the scorer must reject or score low; how many, how they are made, and what a decoy pass proves.
- Stop rules: the spend cap, the pilot cap, a bar missed on the pilot, a scorer below its bar, and budget exhaustion.
- Concurrency: the exact number of calls the harness keeps in flight, where the harness reads that number, and why; one when it has no such setting.
- Held-out exposure: every held-out set the plan touches, with prior exposure named.

Frozen once the pilot starts: a bar, arm, decoy, or stop rule changed after a paid call is a new evaluation with a new preregistration.
A held-out set named in the preregistration is never read, quoted, or summarized by this skill; the dry run reads development items only.

## Step 2: zero-cost dry run

Run the pipeline over real development items with the project's stub or free mode.
The checklist, each item pass or fixed before continuing:

- Price basis: every arm carries a per-item estimate with its basis.
- Output budget: the declared output budget is stated and its floor named.
- Retry behavior: the exact retry behavior is written, not assumed.
- Concurrency: the harness reads the preregistered count from the named setting, observed at zero cost.
- Reservation fit: the recorded concurrency times the largest single item, priced, fits under the spend cap.

A checklist item that cannot pass ends the dry run with the item named; the pilot refuses to start on anything but a pass.

## Step 3: pilot approval

Present, in this order and nothing before it: the preregistration, the dry-run result, the quota state as read, the pilot cap, the worst-case pilot spend - three items per arm at the written retry limit plus the recorded concurrency, priced at the highest per-item cost - the stop rules, and the exact harness command the pilot would execute.
Then ask one question: approve the pilot at that cap, reduce it, or stop here.

No paid call runs before a recorded yes, and both approvals are human decisions: this skill never answers for the caller, never treats silence as yes, and never records its own approval.
A reduced cap is the approved cap; an answer to stop spends nothing and leaves the dry run as the record.

## Step 4: priced pilot

Three items per arm, settled against actual usage, spent only through the project's harness and only under the approved pilot cap.

Before any pilot call, read current quota state through `quota-axi` and record it in the spend table.
A pilot item whose quota read shows no runway is not run; it is reported as blocked by quota, never retried around.

Every pilot attempt is settled with its actual cost from the provider's usage field, or marked unknown when the call was seat-metered or not usage-reported; unknown charges stay visible in every spend table.
The spend table carries, per arm and total: spent, unknown charges, the recorded concurrency, and the worst case - the projection plus the recorded concurrency times the highest per-item cost.
The projection states mean cost per item, the projection to the total item count, and an error band; the band is labeled an estimate.
A pilot call whose cost and in-flight worst case would push the spend past the approved pilot cap is not made; the pilot stops there and reports that cap as the stop rule that fired.

Stop and report, without asking for the full-run approval, when the pilot missed a preregistered bar, when the budget is exhausted, or when the projection exceeds the spend cap.

## Step 5: the full-run approval ask

Present, in this order and nothing before it: the projection, the spend table, the quota state as read, the pilot's per-bar results, the stop rules, and the exact harness command the full run would execute.
Then ask one question: approve the full run at the projected cost, reduce it, or stop here and keep the pilot results as the record.

An approval covers only the run as priced; any change to bars, arms, decoys, or stop rules after approval is a new evaluation with a new preregistration and a new ask.
When the answer is to stop, the pilot results stand as the record and nothing further runs.

## Report

The report names the path that ended the run - a failed quota preflight, a dry-run item that could not pass, a caller decline, a stop rule, or a completed pilot - and records the evidence that path produced: the missing mechanism or failing checklist item when it stopped early; the preregistration path, the dry-run result, and the stop rules when they exist; the quota state as read, the spend table with its recorded concurrency, unknown charges, and worst case, the projection with its error band, and the per-bar pilot results; the spend so far when a stop rule fired; and each approval ask reached with its outcome as the caller's answer.
No approval is asked for a step the run never reached, and any remaining gap is named, never smoothed over.

## Finished

This skill is finished when the run ended on one of these designed paths, named in the report:

- The quota preflight failed, with the missing mechanism named and nothing spent.
- The dry run stopped, naming the checklist item that could not pass.
- The caller stopped at the pilot approval, with nothing spent and the dry run as the record.
- A stop rule fired, with every paid call under the approved cap, the rule named, and the spend so far recorded.
- The pilot completed with the six preregistration sections present, the dry run passed, three items per arm settled or marked unknown, its spend table recorded, and the full-run ask presented as Step 5 requires, with the caller's answer recorded.

No path approves spend on its own, spends past an approved cap, or proceeds past a failed preflight.
