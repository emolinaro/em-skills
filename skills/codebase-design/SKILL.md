---
name: codebase-design
description: Use when designing or improving a module interface, choosing a seam, increasing testability, or making a codebase easier to navigate; do not use as a full implementation or architecture-audit workflow.
---

# Codebase design

Design deep modules: substantial behavior behind a small interface at a clean seam, testable through that interface.

## Vocabulary

Use these terms consistently.

**Module:** anything with an interface and an implementation, from a function to a package or tier-spanning slice.

**Interface:** everything a caller must know to use the module correctly, including types, invariants, ordering, errors, configuration, and performance characteristics.

**Implementation:** the code hidden behind an interface.

**Depth:** the leverage an interface provides.
A deep module exposes substantial behavior through a small interface, while a shallow module makes callers learn nearly as much complexity as it hides.

**Seam:** a place where behavior can change without editing the caller.
Seam placement is a separate decision from the implementation behind it.

**Adapter:** a concrete implementation that occupies a seam and satisfies its interface.

**Leverage:** how much useful behavior each interface concept gives callers.

**Locality:** how much relevant behavior a maintainer can understand without chasing unrelated files.

## Design checks

Ask these questions in order:

1. What behavior should callers obtain?
2. What is the smallest interface that makes that behavior obvious?
3. Which complexity can remain hidden inside the module?
4. Where does behavior genuinely vary, making a seam real?
5. Can callers and tests use the same public interface?
6. Does the proposed shape increase leverage and locality?

Do not introduce a seam for hypothetical variation.
One adapter means the seam may be speculative; two real adapters establish variation.

## Depth tests

**Deletion test:** imagine deleting the module.
If complexity disappears, the module may be a pass-through.
If the complexity reappears across callers, the module is earning its keep.

**Caller-knowledge test:** list every fact a caller must know.
Reduce that list without making important behavior implicit.

**Test-surface test:** tests should cross the same interface as production callers.
If tests must reach past the interface, reconsider the module shape before adding test-only access.

## Designing for testability

- Accept dependencies rather than constructing hard-coded ones inside the behavior under test.
- Return or expose outcomes where practical instead of hiding every result in side effects.
- Keep interface surface small enough that tests describe behavior rather than setup machinery.
- Keep internal seams private unless external callers genuinely need them.

Read [references/deepening.md](references/deepening.md) when several shallow modules may need replacement by one deeper interface.
Read [references/design-it-twice.md](references/design-it-twice.md) when the seam is consequential and multiple interface shapes deserve comparison.

## Decision output

State:

- The module and behavior it owns.
- Its proposed interface, including errors and invariants.
- The seam location and each real adapter.
- Complexity hidden from callers.
- The public test surface.
- Rejected alternatives and why they provide less leverage or locality.

Do not create or change an ADR without explicit human approval.

## Finished

This skill is finished when callers can use a small explicit interface, behavior variation has a justified seam, tests exercise that interface, and hidden complexity remains local to the module.
