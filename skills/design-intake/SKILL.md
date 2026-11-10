---
name: design-intake
description: Use when a new request is not yet decided or scoped and the ambiguity must be resolved before any spec, plan, or implementation work starts; interviews at the minimum depth the decision needs and states which questions it asked and why, distinguishing proceed as asked, proceed with a recorded assumption, and stop for a human-only decision; do not use when the requirement is already decided and needs recording (write-spec), when completed work needs delivery preflight (ship), when the delivery gate itself is authorized (delivery-gate), when the question is whether an idea is worth building and who it serves (product-intake), or when the work is larger than one session and the route to the destination is not yet known (wayfinder).
---

# Design intake

This skill owns the moment before scope exists: turning a request into a decided requirement without inventing anything.

It never widens a narrow ask into a general goal.
It never interviews as ceremony.
It never treats a question the repository can answer as a question for the human.

## Decision order

1. Read the request and the material it points at. State what is asked, what is already fixed by the request or by repository rules, and what is genuinely open.
2. For each open point, apply the question test: would the answer change what gets built, or only how it gets described? Only the first kind is worth asking.
3. For each surviving question, apply the escalation test: is this a decision only the human can make? A question is human-only when it changes a product contract, an authorization boundary, a standing human ruling, spending, or destructive reach - or when the wrong guess is not cheaply reversible.
4. Choose exactly one outcome per open point: ask it, record an assumption for it, or stop on it. Never ask a question whose answer the request, the repository, or a cheap check already contains.

Look before asking: read the files, history, and instructions the request touches before forming a question.
A fact findable in the repository is never an interview question.

## The three outcomes

Every open point ends in exactly one of these states, stated explicitly:

- **Proceed as asked.** The request is unambiguous enough for the work at hand. No questions, no assumptions. Interviewing here would be ceremony; the skill's job in this case is to say so and get out of the way.
- **Proceed with a recorded assumption.** Open points exist, but each is reversible, unconstrained by any human ruling, and cheaper to state than to ask. Record every assumption in one visible place, each with its reason and the cost of being wrong, so the human can reject any of them in one line. An assumption is not a decision; label it as yours.
- **Stop for a decision.** At least one open point is human-only and passes the escalation test. Present the decision, the realistic options with their consequences, and your recommendation, then wait. Do not proceed on a guess about a human-only question, and do not soften a stop into an assumption.

A request may split: proceed on the decided parts, record assumptions on the reversible parts, and stop only on the genuinely human parts. Say which parts are which.

## Interview discipline

When questions are warranted, interview to the minimum depth the decision needs:

- Ask about what gets built before how it gets built.
- One round at a time; each question states what its answer would change.
- Fewer questions with more leverage beats exhaustive coverage; three questions that unblock the work beat fifteen that catalogue it.
- A question whose answer the request already contains, or that a repository read answers, is a defect in the interview, not thoroughness.

Report at the end: which questions were asked and why, which assumptions were recorded and why they were not asked, and which decisions remain with the human.

## Boundaries

This skill stops when the requirement is decided. Recording it as an executable specification belongs to `write-spec`.
Preparing completed work for delivery belongs to `ship`; running the authorized delivery gate belongs to `delivery-gate`.
Neither is triggered by clarifying a request.

It does not write design documents as ceremony. It produces the decided requirement, its recorded assumptions, and its open decisions - the inputs `write-spec` consumes - not a document whose purpose is approval theater.

For product strategy questions (who the product serves, whether the idea is worth building), stop and name the product decision for `product-intake` rather than interviewing for it here; for work larger than one session whose route is not yet known, name the map for `wayfinder` rather than interviewing for the route.

## Finished

This skill is finished when the request has one explicit outcome per open point - asked, assumed with a recorded reason, or stopped on - the interview report names every question and its purpose, nothing was invented or widened, and the decided requirement is ready for `write-spec`.
