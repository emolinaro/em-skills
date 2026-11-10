---
name: design-review
description: Use when a live interface must be judged against its design source of truth - visual hierarchy, spacing, consistency, and interaction quality reported from real screenshots with before and after evidence; read-only by default; do not use for functional QA of whether a feature works (qa), for scoring a proposed interface plan before it is built (design-plan-review), or for developer onboarding experience (dx-review).
---

# Design review

Judge an interface that exists, on evidence captured from the real interface.
Every finding names what the eye is shown; none of it is reasoned from source code alone.
This skill never certifies that work is complete; that judgment belongs to `verify-completion`.

Default mode is report-only.
Fixing source, editing styles, or cleaning up findings is separate explicit authorization; when it is not given, the worktree stays unchanged.
It never pushes, opens a pull request, or runs the delivery gate.

## Mechanisms

Browser evidence: `chrome-devtools-axi` owns browser operations; `browser-control` is its local task and evidence guide.
Preflight, read-only, before any evidence gathering:

```sh
command -v chrome-devtools-axi && chrome-devtools-axi --help >/dev/null 2>&1
```

When the preflight fails, stop, name the missing mechanism, and report it.
Never substitute another browser tool, never improvise visual judgments without captured evidence, and never proceed as if the evidence existed.
Do not install, upgrade, or repair the mechanism here.

When a finding would be served by a visual review surface for human feedback, `lavish-axi` owns that surface; read its installed `lavish` owner skill, and have that surface write its artifact outside the reviewed worktree, in the task's scratch or evidence location.
Preflight it, read-only, before use - a plain `lavish-axi --help` creates its state directory and sends telemetry on every run, so pin the state root at the filesystem root and disable telemetry:

```sh
command -v lavish-axi && LAVISH_AXI_STATE_DIR=/ LAVISH_AXI_TELEMETRY=0 lavish-axi --help >/dev/null 2>&1
```

When this preflight fails, stop, name the missing mechanism, and report it - never substitute another surface and never proceed as if the review surface existed.

## Establish the source of truth

Find the project's design source of truth before judging anything: a design system document, token files, or theme configuration the code ships.
Read what exists; the rendered page is calibrated against it, and a deviation from it is a finding even when the deviation looks fine in isolation.
When no source of truth exists, say so, judge against universal principles, and record that no project system was available - do not invent one.

## Scope

Identify the target URL or running app, the pages in scope, and the viewport set.
Default to desktop, tablet, and mobile captures per page.
Preserve the user's existing session and unrelated tabs, and follow the credential rule in `browser-control` on every page, signed in or not.

## Capture baseline evidence

For each in-scope page, working through `browser-control`:

1. Capture the first impression as a full-page screenshot before any analysis.
2. Record what the eye gets: the one thing the page communicates, the first three points the eye lands on, and whether those are the three the design intends.
3. Capture responsive screenshots at each viewport.
4. Read console and network evidence so visual judgments are not made over silent failures.
5. Extract the rendered system through page evaluation: font families in use, unique colors, heading sizes and weights, spacing values, and touch target sizes.

Judge the extracted system the same way as the documented one: more than three font families, more than twelve unique non-gray colors, skipped heading levels, non-scale spacing values, and sub-44px targets are findings.

## Audit categories

For each page, judge with impact and category:

1. **Visual hierarchy.** One clear focal point and one primary action per view; above-the-fold purpose readable in three seconds; the squint test still shows hierarchy; whitespace intentional rather than leftover.
2. **Typography.** A scale rather than arbitrary sizes; line length 45 to 75 characters; body text at or above 16px; no skipped heading levels; labels at or above 12px.
3. **Color and contrast.** Body text 4.5:1 and large text 3:1; semantic colors consistent; no color-only encoding; dark mode uses elevation, not lightness inversion.
4. **Spacing and layout.** A spacing scale rather than arbitrary values; alignment consistent; related items closer together than distinct sections; maximum content width set; no horizontal scroll at any viewport.
5. **Interaction states.** Hover, focus-visible, active, disabled, loading, empty, and error states all specified by the design; skeletons match real content shape; empty states carry a message and a next action; every interactive target at or above 44px.
6. **Consistency.** The same button, form, and card rendered the same way on every page; tone consistent; spacing rhythm carries across pages.
7. **Motion.** Every animation communicates a state change; durations 50 to 700ms; only transform and opacity animated; reduced-motion preference respected.
8. **Generic-pattern check.** Default font stacks as the display voice, uniform card grids, centered everything, decorative blobs, emoji as design elements, and cookie-cutter section rhythm are findings, not style.

Trace every judgment to a principle, the project system, or the captured evidence - never to taste alone.

## Interaction findings

Walk the key user flow with authorized interactions only, capturing before and after states.
Judge response feel, transition quality, and feedback clarity the same way: a click with no visible result inside a second, a transition that communicates nothing, or a success only visible in the console are each findings.

## Report

One finding per entry, in this order:

- Severity: high, medium, or polish.
- Page and location in the page.
- The claim about what the eye is shown.
- The evidence: the captured screenshot or extracted values, with the evidence path retained per `browser-control`.
- The principle or project-system rule it violates.

Follow the findings with an explicit did-not-check list naming every in-scope page and viewport not captured, and every category not judged.
An empty findings list with an empty did-not-check list is a claim of full coverage; do not make it by accident.

## Before and after verification

When a fix was applied under separate authorization, re-capture the same page from the same state and viewport, keep both captures under distinct names, and verify the specific finding is resolved and no adjacent defect appeared.
The comparison is evidence; it is not a completion certificate.

## Boundaries

This skill never drives functional QA or reports whether a feature works; that is `qa`.
It never scores a proposed interface plan before implementation; that is `design-plan-review`.
It never audits developer onboarding or error-message ergonomics as a developer-experience surface; that is `dx-review`.
It never allocates, returns, or administers a worktree; that lifecycle belongs to the installed worktree owner (`worktree-use` documents its authority boundary).

## Finished

This skill is finished when every in-scope page is judged from captured evidence, each finding carries its severity, location, claim, evidence, and violated rule, the did-not-check list is explicit, and the worktree is unchanged unless fixes were separately authorized.
