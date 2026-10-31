---
name: verify-completion
description: Use when about to claim work is complete, fixed, correct, or passing, or before committing a finished change; do not use as a substitute for the implementation workflow itself.
---

# Verify completion

Evidence must precede every success claim.

## The rule

```text
NO COMPLETION CLAIM WITHOUT FRESH VERIFICATION EVIDENCE
```

If the proving command was not run after the final relevant change, the result is unknown.
Confidence, inspection, and a previous run are not substitutes.

## Gate

Before saying work is complete or expressing satisfaction:

1. Name the exact claim.
2. Identify the command or observation that proves that claim.
3. Run the complete check after the final change.
4. Read the full output, exit status, warnings, skipped checks, and failure count.
5. Compare the evidence with the claim.
6. State the verified result, or state the actual gap without optimistic wording.

Do not broaden a narrow result.
A passing unit test does not prove the build, a passing linter does not prove runtime behavior, and a clean diff does not prove the requirements.

## Evidence map

| Claim | Required evidence | Insufficient evidence |
|---|---|---|
| Tests pass | Fresh project test output with zero failures | An earlier or targeted-only run |
| Lint is clean | Fresh configured lint output with zero errors | Formatting alone |
| Build succeeds | Fresh build with exit status zero | Type checks or source inspection |
| Bug is fixed | Original end-user reproduction now passes | Changed code or a unit test alone |
| Regression test works | The test was observed red before the fix and green after it | A test that only ever passed |
| Requirements are met | Requirement-by-requirement evidence | Tests passing without a scope check |
| Repository is clean | Version-control status after the final commit | Remembering what was staged |

## Required final sweep

Use the repository's own commands and instructions.
Run the relevant formatter, linter, tests, build or type checks, and repository-level validation.
For a UI or user-facing fix, also rerun the closest end-user path and inspect the resulting interface carefully.

If a broad check cannot run, report the exact reason and the narrower evidence that did run.
Never convert partial verification into a full completion claim.

## Stop signs

Stop and verify when any of these thoughts appear:

- "This should work now."
- "The change is too small to re-run everything."
- "The agent or tool said it succeeded."
- "The targeted test is enough."
- "I am almost out of time."
- "I can phrase the claim more cautiously."

Different wording does not change the evidence requirement.

## Publication boundary

Verification does not authorize a push, pull request, merge, deploy, destructive action, or check waiver.
Ask for the required human decision before any such action.

## Finished

This skill is finished when every reported success claim cites fresh matching evidence, every unverified area is named, and no publication action was taken without explicit authorization.
