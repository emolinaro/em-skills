---
name: eval-plan
description: Use when a paid evaluation must be designed and preregistered before any money is spent - bars, arms, decoys, and stop rules written down first, then a zero-cost dry run, then a three-item priced pilot whose spend table gates an explicit human approval; it never spends without that approval and never runs the full paid evaluation itself; not for judging the value of existing tests (test-audit), not for driving a product surface for behavior evidence (qa), not for recording a decided requirement (write-spec), and not for turning a decided specification into implementation slices (write-plan).
---

# Eval plan

Stand between an evaluation idea and the first priced call: preregister what counts and what stops the run, prove the pipeline at zero cost, then run a three-item priced pilot whose spend table is the only thing an approval is asked against.
The deliverable is a preregistration, a dry-run result, a pilot spend table, and an approval ask; never a completed paid evaluation.

This skill plans a measurement and its budget.
It never spends before the approval gate and never approves its own spend.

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
- Stop rules: the spend cap, a bar missed on the pilot, a scorer below its bar, and budget exhaustion.
- Held-out exposure: every held-out set the plan touches, with prior exposure named.

Frozen once the pilot starts: a bar, arm, decoy, or stop rule changed after a priced call is a new evaluation with a new preregistration.
A held-out set named in the preregistration is never read, quoted, or summarized by this skill; the dry run reads development items only.

## Step 2: zero-cost dry run

Run the pipeline over real development items with the project's stub or free mode.
The checklist, each item pass or fixed before continuing:

- Price basis: every arm carries a per-item estimate with its basis.
- Output budget: the declared output budget is stated and its floor named.
- Retry behavior: the exact retry behavior is written, not assumed.
- Reservation fit: the largest single item, priced, fits under the spend cap.

A checklist item that cannot pass ends the dry run with the item named; the pilot refuses to start on anything but a pass.

## Step 3: priced pilot

Three items per arm, settled against actual usage, spent only through the project's own harness.

Before any pilot call, read current quota state through `quota-axi` and record it in the spend table.
A pilot item whose quota read shows no runway is not run; it is reported as blocked by quota, never retried around.

Every pilot attempt is settled with its actual cost from the provider's usage field, or marked unknown when the call was seat-metered or not usage-reported; unknown charges stay visible in every spend table.
The spend table carries, per arm and total: spent, unknown charges, and the worst case with one in-flight call per worker.
The projection states mean cost per item, the projection to the total item count, and an error band; the band is labeled an estimate.

Stop and report, without asking for approval, when the pilot missed a preregistered bar, when the budget is exhausted, or when the projection exceeds the cap.

## Step 4: the approval ask

Present, in this order and nothing before it: the projection, the spend table, the quota state as read, the pilot's per-bar results, the stop rules, and the exact harness command the full run would execute.
Then ask one question: approve the full run at the projected cost, reduce it, or stop here and keep the pilot results as the record.

The approval is a human decision.
This skill never answers it, never treats silence as yes, and never records its own approval.
An approval covers only the run as priced; any change to bars, arms, decoys, or stop rules after approval is a new evaluation with a new preregistration and a new ask.
When the answer is to stop, the pilot results stand as the record and nothing further runs.

## Report

The report states the preregistration path, the dry-run checklist result, the quota state as read, the spend table with its unknown charges and worst case, the projection with its error band, the per-bar pilot results, the stop rules, and the approval ask with its outcome recorded as the caller's answer.
Any gap - a quota read that failed its preflight, an unsettleable charge, a skipped checklist item - is named in the report, never smoothed over.

## Finished

This skill is finished when the preregistration is complete with all five sections, the dry run passed its checklist or stopped naming the failing item, the pilot either ran three items per arm with every attempt settled or marked unknown and recorded its quota state and spend table, the stop rules fired or the approval ask was presented with the projection, spend table, quota state, per-bar results, stop rules, and exact harness command, and the caller's answer is recorded without this skill approving, spending beyond the pilot, or proceeding past a failed preflight.
