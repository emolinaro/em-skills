---
name: design-plan-review
description: Use when a proposed interface plan or design document must be scored dimension by dimension before implementation, with concrete what-would-make-this-a-10 guidance for each gap; read-only, it never edits the plan; do not use for auditing an interface that already exists (design-review), for functional QA (qa), or for developer experience review (dx-review).
---

# Design plan review

Score a proposed interface plan before implementation begins.
The plan is the artifact; implementation has not started.
The deliverable is a scored review with concrete guidance, never an edited plan.

This skill never edits the plan it reviews, never writes review footers into it, and never applies its own fixes.
A fix is separate explicit authorization for a different task.
It never certifies the plan is ready; that judgment belongs to the human who reads the review.

## Scope gate

Name the review target before any scoring: the plan file, a pasted plan, or a design document.
When the target is ambiguous, ask one focused question and stop until it is answered.
When the plan has no interface scope - no screens, user-facing interactions, or design-system changes - say so and stop; a design review does not apply.

Read the plan in full, plus the project's design source of truth and the surrounding specification, before scoring.
Map what UI the plan covers, what design system it must align with, and what existing patterns it should reuse.

## Mechanisms

This skill scores text; browser work is not required.
When the plan references a live surface and a look at the running interface is needed to ground a judgment, `chrome-devtools-axi` owns browser operations and `browser-control` is its local task and evidence guide.
Preflight, read-only, before any browser evidence:

```sh
command -v chrome-devtools-axi && chrome-devtools-axi --help >/dev/null 2>&1
```

When the preflight fails, stop, name the missing mechanism, and report it.
Score from the plan text alone rather than substituting another browser tool or proceeding as if the interface had been seen.
Do not install, upgrade, or repair the mechanism here.

When a visual review surface for human feedback on a proposed direction is wanted, `lavish-axi` owns that surface; read its installed `lavish` owner skill, and have that surface write its artifact outside the reviewed worktree, in the task's scratch or evidence location.
Preflight it, read-only, before use - a plain `lavish-axi --help` creates its state directory and sends telemetry on every run, so pin the state root at the filesystem root and disable telemetry:

```sh
command -v lavish-axi && LAVISH_AXI_STATE_DIR=/ LAVISH_AXI_TELEMETRY=0 lavish-axi --help >/dev/null 2>&1
```

When this preflight fails, stop, name the missing mechanism, and report it - never substitute another surface and never proceed as if the review surface existed.

## Score each dimension

Rate each dimension 0 to 10, working from the plan text and any authorized evidence.
For every score below 10, state exactly what a 10 looks like for this plan, then the concrete gap.

1. **Information architecture.** Does the plan define what the user sees first, second, third on each screen, and the navigation flow between them? A 10 names the hierarchy for every screen; a plan that says only what the backend does is a 3 or lower.
2. **Interaction states.** Does the plan specify loading, empty, error, success, and partial states for each feature, as what the user sees rather than backend behavior? A 10 covers every state for every feature; an unspecified empty state ships as "No items found."
3. **User journey.** Does the plan storyboard the steps, what the user does, and what the design does to support each step, including the first-time and hundredth-time use? A 10 shows the journey, not single screens.
4. **Specificity.** Does the plan name the font, spacing scale, color system, and interaction pattern, or does it say "clean, modern UI" and "cards with icons"? A 10 names decisions; vague descriptions are findings, one per vague surface.
5. **Design-system alignment.** Does the plan use the existing system's tokens and components, naming them, and justify each new component against the existing vocabulary? A 10 cites tokens; a plan with no source of truth to align to records that as a gap in itself.
6. **Responsive and accessibility.** Does the plan specify layout per viewport as intentional design rather than "stacked on mobile", plus keyboard navigation, landmarks, contrast, and touch targets at or above 44px? A 10 covers every viewport and every input mode.
7. **Generic-pattern risk.** Does the plan describe an interface specific to this product, or one assembled from default template shapes - the symmetric three-feature grid, the icon-in-circle, centered everything, uniform rounded cards? A 10 could not be mistaken for any other product's plan.
8. **Unresolved decisions.** List every decision the plan defers without saying it defers it, each with what happens if an implementer guesses: the mobile navigation pattern, the empty-state copy, the destructive-action confirmation. A 10 has none silently deferred.

A gap the plan itself already lists as deferred is still an unresolved finding; knowing about a gap is not resolving it.

## Finding standard

Each finding carries:

- Dimension and current score.
- The gap, as a claim about the plan text.
- The evidence: the plan section and line.
- Severity: high for gaps an implementer would guess wrong, medium for gaps that degrade polish, low for deferred niceties.
- What a 10 looks like, concretely, for this plan.

## Report

Lead with the per-dimension scorecard and the overall picture.
Then one finding per gap, in the order above.
Close with the unresolved-decision list and the did-not-check list naming every dimension that could not be scored from the available text.

The review is delivered as a report to the caller; it is never appended to the plan file.

## Boundaries

This skill never audits a rendered interface; that is `design-review`.
It never judges functional correctness or drives the product; that is `qa`.
It never reviews a diff for correctness and production risk; that is `code-review`.
It never runs the delivery gate, pushes, or publishes.
It never allocates, returns, or administers a worktree; that lifecycle belongs to the installed worktree owner (`worktree-use` documents its authority boundary).

## Finished

This skill is finished when every dimension is scored, every sub-10 score states what a 10 looks like for this plan, every finding cites its plan location, the unresolved decisions are listed, and the plan file is byte-for-byte unchanged.
