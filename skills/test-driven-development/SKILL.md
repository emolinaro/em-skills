---
name: test-driven-development
description: Use when implementing a feature, bug fix, refactor, or behavior change that can be exercised through code; do not apply to a throwaway prototype or generated artifact without an explicit human decision.
---

# Test-driven development

```text
NO PRODUCTION BEHAVIOR WITHOUT AN OBSERVED FAILING TEST FIRST
```

The failure proves the test can detect the missing or broken behavior.
A test written after implementation provides coverage, but it does not provide that proof.

## Choose the public seam

Identify the interface a real caller uses and the behavior the caller observes.
Prefer a vertical slice through that interface over isolated tests of private helpers.

A good seam:

- Exposes user or caller behavior rather than implementation structure.
- Lets production and tests use the same contract.
- Keeps setup proportional to the behavior.
- Makes errors and side effects observable.

If the seam is an architectural decision with meaningful alternatives, obtain the human decision before locking it in.

## Red

Write the smallest test for one behavior.
Name the production change that would make it fail.
Run the test and confirm:

- It fails rather than crashing for test setup.
- The failure message matches the missing or broken behavior.
- It fails through real code, not only a mock expectation.

If it passes immediately, the test is not red.
Change the test or find the existing behavior before implementation.

## Green

Write the smallest production change that satisfies the failing behavior.
Do not add speculative options, unrelated cleanup, or extra abstractions.

Run the test and confirm it passes.
Then run the adjacent test set to detect local regressions.

## Refactor

Only after green, improve names, remove duplication, and deepen the module if the public seam benefits.
Keep the test green throughout.
Start the next behavior with a new red test.

## Test-quality checks

Reject tests that:

- Read or grep implementation source and treat matching text as behavior.
- Assert only that a mock was called without proving the user-visible outcome.
- Reimplement the production algorithm in the expectation.
- Can pass when the production path is deleted or replaced with a constant.
- Depend on private structure that callers never see.
- Weaken, skip, or narrow existing checks to reach green.

Ask the tautology question: could this test pass because the test and implementation repeat the same mistake?
Use independent expected values, contract examples, or a distinct oracle.

Use mocks only at unavoidable external seams, and assert the resulting behavior or state as well as the interaction.

## Exceptions

Throwaway prototypes, generated code, and declarative configuration may need a different proof strategy.
Do not silently exempt them.
State the reason and obtain an explicit human decision when production confidence would otherwise be reduced.

## Final verification

Before completion, run the repository's formatter, linter, full relevant test suite, build or type checks, and repository-level validation.
Report every failure, including failures outside the edited files.

## Finished

This skill is finished when every changed behavior has an observed red-green cycle through a public seam, tests are independent and non-tautological, refactoring stayed green, and repository-level checks pass or are reported precisely.
