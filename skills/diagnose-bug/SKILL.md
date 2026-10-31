---
name: diagnose-bug
description: Use when a bug, regression, flaky behavior, or unexplained performance problem must be reproduced and traced to a root cause before any fix; do not use when the desired behavior is already specified and no failure exists.
---

# Diagnose a bug

No fix before reproduction.
The first job is to build the shortest trustworthy feedback loop that experiences the failure as the user does.

## 1. Establish the user path

Write down:

- What the user did.
- What they observed.
- What should have happened.
- The environment, data, account state, timing, and version involved.
- The closest end-user surface that can reproduce it: browser, device, CLI, API, worker, or integration.

Run that path before reading toward a favorite theory.
Use `chrome-devtools-axi` for browser reproduction and `browser-control` for command and evidence guidance.
Capture the exact output, screenshot, console entries, network exchange, logs, timing, and exit status that establish the baseline.

If the failure cannot be reproduced, improve observability or narrow environmental differences.
Do not change production behavior merely to see whether the symptom moves.

## 2. Make the loop red-capable

The loop must fail when the bug is present and pass when the behavior is correct.
Minimize duration and irrelevant setup without moving away from the real surface.

For intermittent failures:

- Repeat with a bounded count and record frequency.
- Capture timestamps and correlated identifiers.
- Wait on observable conditions rather than fixed sleeps.
- Vary one suspected condition at a time.

## 3. Trace the cause backward

Start at the bad value, side effect, or latency and follow it toward its source.

At each boundary ask:

1. Which component produced this observation?
2. What input, state, and condition selected that path?
3. Where was that input created or transformed?
4. What evidence distinguishes the suspected path from its alternatives?

Instrument boundaries when existing evidence cannot answer these questions.
Keep instrumentation minimal, labeled, and removable.

## 4. Test one hypothesis

State one falsifiable hypothesis and its predicted observation.
Run the smallest safe probe that distinguishes it from alternatives.
Record the evidence and accept or reject the hypothesis before changing another variable.

Do not stack speculative fixes.
Do not treat a changed symptom as proof of cause.

After three failed hypotheses, stop and escalate.
Report the reproduction, evidence, hypotheses, why each failed, remaining uncertainty, and the next decision or access needed.
Starting a fourth speculative fix without new evidence is not progress.

## 5. Fix from the root

Once the cause is demonstrated:

1. Add a regression test through the public seam and observe it fail for the diagnosed reason.
2. Implement the smallest root-cause fix.
3. Observe the regression test pass.
4. Run adjacent and repository-level tests.
5. Rerun the original end-user path.
6. Remove temporary instrumentation and confirm the loop still passes.

Do not weaken tests, swallow errors, add arbitrary retries, or extend timeouts unless the diagnosed contract specifically requires that change.

## Finished

This skill is finished when the original user-aligned reproduction passes, the root cause is supported by evidence, a regression test proves the failure and fix, related checks are green, and temporary diagnostic changes are removed.
