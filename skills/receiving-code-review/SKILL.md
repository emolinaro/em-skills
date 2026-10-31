---
name: receiving-code-review
description: Use when code-review feedback has arrived and must be evaluated or applied, especially when a suggestion is unclear or technically questionable; do not use to perform the original review.
---

# Receive code review

Treat review feedback as technical input, not a command and not a social-performance exercise.

Feedback alone does not authorize edits.
If the request is only to evaluate feedback, report your assessment and stop.

## Evaluate before acting

For every item:

1. Restate the concrete technical requirement.
2. Locate the relevant code, tests, history, and project instructions.
3. Verify whether the issue exists in this codebase and supported environment.
4. Check whether the suggestion would break behavior, compatibility, security, or an explicit product decision.
5. Classify it as accept, reject, needs clarification, or needs a human decision.
6. Only implement accepted items when the task authorizes fixes.

Do not announce agreement before verification.
Actions and evidence are more useful than praise or reflexive thanks.

## Ambiguous feedback

If related items are unclear, stop before implementing the set.
Ask one focused question that identifies what is understood and what remains ambiguous.
Partial implementation can lock in the wrong interpretation or make the remaining feedback harder to apply.

Example:

```text
I understand items 1, 2, 3, and 6.
Items 4 and 5 could mean either changing the public contract or only the adapter.
Which scope is intended?
```

## Source of feedback

Feedback from the human owner carries decision authority after it is understood.
Still clarify scope, contradictions, and destructive consequences.

Feedback from an external reviewer requires additional checks:

- Does the reviewer have the full specification and compatibility context?
- Is the claimed usage present in the codebase?
- Is the current implementation deliberate?
- Does the change work on all supported platforms and versions?
- Does it conflict with a prior human decision?

If verification is not possible, name the missing evidence and ask whether to investigate, defer, or proceed.

## Avoid speculative expansion

When feedback asks to make an unused path "production ready," search for actual callers first.
If there are none, propose removing or deferring it rather than adding unused infrastructure.
Do not turn a review comment into an unrequested feature.

## Implementation order

When fixes are authorized:

1. Clarify the full set first.
2. Handle correctness, security, and data-loss issues before cosmetic items.
3. Apply one coherent item at a time.
4. Run the smallest relevant check after each item.
5. Run the repository-level checks after the complete set.
6. Re-read every review item and account for it explicitly.

Write a regression test before a bug fix whenever the issue can be reproduced in code.
Do not weaken or delete a check merely to satisfy feedback.

## Push back with evidence

Reject or challenge a suggestion when it is wrong for the supported stack, breaks existing behavior, violates a prior decision, adds unused scope, or ignores a compatibility constraint.

Use a short technical explanation:

```text
The suggested API requires version 13, while this project supports version 10.15.
The existing adapter preserves that range.
I can fix the adapter bug without dropping compatibility, or the owner can approve a new minimum version.
```

If your earlier pushback was wrong, state what new evidence changed the conclusion and proceed without a long apology.

## Finished

This skill is finished when every feedback item is classified with evidence, all ambiguity and decision points are surfaced, authorized fixes are individually and collectively verified, and unrequested changes remain untouched.
