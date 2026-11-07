---
name: write-spec
description: Use when a requirement has been decided and must be recorded as an executable specification - decided requirement, acceptance criteria as checks that can be run, explicit exclusions, and remaining open questions, each with provenance marked as human statement, evidence, or agent assumption; ambiguity in the input is surfaced as a defect, never smoothed over; do not use to interview a request that is not yet decided (design-intake), to prepare completed work for delivery (ship), or to run the authorized delivery gate (delivery-gate).
---

# Write spec

This skill owns the executable specification: the artifact parallel and planned execution consume.
It records decisions that exist. It does not make them.
Interviewing an undecided request belongs to `design-intake`; if the input is not yet decided, stop and send it there.

Ambiguity in the input is a defect in this skill's output.
Surface it, never smooth it over: a spec that quietly resolves an open question is a spec that lies about what was decided.

## Spec shape

Every spec contains exactly these sections:

1. **Decided requirement.** What will be true when the work is done, stated once, in the project's own vocabulary. Not a wish, not a direction - a statement a stranger could check.
2. **Acceptance criteria.** Every criterion is a check that can be run: a command, a greppable state, a test, an observable behavior with its exact observation. A criterion that cannot be run is a defect, not a placeholder: make it runnable or move it to open questions. "Works correctly" and "edge cases handled" are not criteria.
3. **Explicit exclusions.** What is deliberately not in scope, named concretely. The things refused are often the most valuable lines in the document; an empty exclusions section means the spec was not interrogated, not that everything is included.
4. **Open questions.** What remains undecided, each with its consequence: what a wrong default would cost, and who owns the answer. An open question is not a defect; a silent one is.
5. **Provenance.** Every recorded decision carries its source, marked as exactly one of: **human statement** (the human said it, in the request or an answer), **evidence** (a command, file, test, or history shows it), or **agent assumption** (the agent filled a gap; the assumption and its reason are recorded where the human can reject it). A decision with no mark is a defect. An agent assumption never masquerades as a human decision.

## Authoring rules

- Use the project's own nouns and existing decisions; never generic product-management boilerplate.
- Record only decisions that were actually made. If a section has nothing true to say, say "none" and why; inventing content to fill a section is the failure this skill exists to prevent.
- Prefer one criterion that a machine can run over three that a person must judge.
- Where a decision rests on evidence, name the evidence (file, command, commit) so it can be re-verified after it drifts.
- Keep seams and interfaces at the level the decision fixed. Do not embed code that would rot, and do not leave design decisions for the implementer to discover.

## Ambiguity as defect

While writing, treat every gap as a finding:

- An unmarked decision is a defect: mark its provenance or delete it.
- A criterion that cannot be run is a defect: make it runnable or move it to open questions.
- Any gap that is human-only and passes `design-intake`'s escalation test is not yours to fill: an assumption never changes a product contract, an authorization boundary, a standing human ruling, spending, or destructive reach, and is never recorded where the wrong guess is not cheaply reversible. Escalate such a gap to an open question or return the input to `design-intake`.
- Two statements that contradict are a defect: do not average them; record both and mark the conflict as an open question.

A spec that surprises its reader with decisions they never made has failed, even if every check passes.

## Boundaries

Filing the spec as a tracker issue is optional and requires explicit approval; never file, spawn, or publish without it.
Preparing completed work for delivery belongs to `ship`; running the authorized delivery gate belongs to `delivery-gate`. Writing this document authorizes neither.

## Finished

This skill is finished when every decision carries one provenance mark, every acceptance criterion can be run, exclusions name real refusals, every remaining ambiguity sits in open questions with its consequence, and nothing in the document was invented to fill a section.
