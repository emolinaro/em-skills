---
name: dx-review
description: Use when the developer experience of a product, API, CLI, SDK, or documentation must be judged - the target developer persona, time to first success, onboarding friction, error-message quality, and plan-versus-reality gaps - reported with evidence; read-only; combines plan review (browser optional) and live audit (browser required); do not use for visual design quality (design-review) or for auditing whether documentation is true (documentation-audit).
---

# DX review

Judge the experience a developer has with a developer-facing product: an API, CLI, SDK, library, platform, or documentation.
The deliverable is an evidence-backed report of friction and mismatch, not a fix.
This skill never certifies work is complete, never runs the delivery gate, never pushes or publishes.

Default mode is report-only; a fix is separate explicit authorization.

## Modes

- **Plan mode:** the product is not built yet. Score the plan's developer-experience decisions; browser work is optional and used only to ground judgments against reference material.
- **Live mode:** the product exists. Exercise the real surfaces; browser work is required for anything web-facing.
- **Boomerang:** when a prior plan-mode review exists, compare its scores against live findings and report where reality fell short.

## Mechanisms

Browser evidence: `chrome-devtools-axi` owns browser operations; `browser-control` is its local task and evidence guide.
Preflight, read-only, before any browser evidence:

```sh
command -v chrome-devtools-axi && chrome-devtools-axi --help >/dev/null 2>&1
```

When the preflight fails: in live mode, stop, name the missing mechanism, and report it - never substitute another browser tool and never proceed as if live surfaces had been exercised; in plan mode, score from the plan text and record that no live evidence was gathered.
Do not install, upgrade, or repair the mechanism here.

When a visual review surface for human feedback is wanted, `lavish-axi` owns that surface; read its installed `lavish` owner skill, and have that surface write its artifact outside the reviewed worktree, in the task's scratch or evidence location.
Preflight it, read-only, before use - a plain `lavish-axi --help` creates its state directory and sends telemetry on every run, so pin the state root at the filesystem root and disable telemetry:

```sh
command -v lavish-axi && LAVISH_AXI_STATE_DIR=/ LAVISH_AXI_TELEMETRY=0 lavish-axi --help >/dev/null 2>&1
```

When this preflight fails, stop, name the missing mechanism, and report it - never substitute another surface and never proceed as if the review surface existed.

## Establish the persona

Before scoring, name the target developer from evidence: the README's audience statement, the package description, and the docs.
Different developers need different things; a founder copying a quick start needs different surfaces than a platform engineer evaluating reliability.
State the named persona, its tolerance for setup friction, and what it expects to exist before trying.
When the persona cannot be named from evidence, say so - that is itself a finding.

## Dimensions

Score each 0 to 10, with evidence for every score and its evidence state marked: tested (driven live), read (resolved from files or help output), or inferred (labeled, never presented as tested).

1. **Getting started.** From the documented start state to a first understood success: steps, time, and copy-paste completeness of the quick start. Name the clock's start and end explicitly.
2. **API, CLI, and SDK ergonomics.** Naming consistency across the surface, sensible defaults where the simplest call gives a useful result, progressive disclosure, and discoverability from help output.
3. **Error messages.** Trace real error paths: a missing required argument, an unknown flag, and one unexpected failure. Each is judged on whether it says what happened, gives a fix on the first or last line, states the recovery, and does not leak secrets. A failure signalled as success or a secret in a trace is a high-severity finding.
4. **Documentation findability.** Whether the persona can find what they need quickly and whether examples are copy-paste complete. Any documentation defect beyond those two belongs to `documentation-audit`, is recorded as context, and is never scored here as documentation truth.
5. **Upgrade path.** Deprecation warnings, migration guidance, and compatibility policy, judged from changelogs and release notes.
6. **Environment fit.** Non-interactive mode, structured output, CI suitability, and cross-platform behavior.

In plan mode, score each dimension from the plan text and record what the plan specifies versus leaves to chance.
In live mode, drive the real surface: run the CLI help, safe rejected forms, and other read-only commands freely, follow the documented getting-started path, and exercise web surfaces through `browser-control`.
Obtain explicit authorization once per run before any destructive, paid, production, or externally visible step, and record an unapproved path as not exercised.
Run every live step that writes - installing, scaffolding, or following a quick start - in a disposable environment, a temporary HOME or an isolated copy of the project, so the reviewed worktree is untouched; a step that can only run in place is resolved without its mutating form and recorded as not exercised.
Report every artifact a live step generated, with its path, instead of claiming the tree is unchanged.

## Boomerang comparison

When prior plan-mode scores exist, present the comparison: dimension, plan score, live score, delta, and alert on any dimension where live fell short of plan by more than two points.
Where a plan promised a time to first success, report the measured time against it.
Name every dimension that was not comparable because it was not tested live.

## Finding standard

Each finding carries:

- Severity: high for friction that stops or misleads the persona at first contact, medium for friction that degrades trust, low for polish.
- Location: the document, command, or surface, with file and line where it is text.
- The friction as the persona experiences it, with the time or step at which they hit it.
- Evidence: the captured output, screenshot, or file read, with its evidence state and any secret redacted.
- The repair direction, stated without implementing it.

## Report

Lead with the persona and mode.
Then the scorecard with evidence states, findings in severity order, the boomerang comparison when applicable, and the did-not-test list naming every dimension scored by inference and every surface not driven.
Silence must never be mistaken for coverage.

## Boundaries

This skill never judges visual design quality; that is `design-review`.
It never judges whether the feature works; test execution and defect reporting belong to `qa`.
It never audits whether documentation is true; that is `documentation-audit`, which checks documented claims against reality - this skill reports the friction the persona experiences.
It never reviews a diff for correctness and production risk; that is `code-review`.
It never certifies completion (`verify-completion`) or runs the delivery gate.
It never allocates, returns, or administers a worktree; that lifecycle belongs to the installed worktree owner (`worktree-use` documents its authority boundary).

## Finished

This skill is finished when every dimension carries a score with its evidence state, every finding names the persona's friction with evidence, the did-not-test list is explicit, any boomerang comparison is stated, and the reviewed worktree is unchanged or every artifact a live step generated is reported.
