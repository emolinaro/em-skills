---
name: product-intake
description: Use when the question is whether an idea is worth building and for whom - product strategy, demand evidence, who the user is, the narrowest wedge, and premise challenge - not how to build it; manual or high-ambiguity trigger only; do not use for a decided feature whose requirements or implementation approach are being pinned down (design-intake, write-spec, write-plan) or for autonomous execution.
---

# Product intake

This skill owns the product question that comes before design: whether the thing is worth building at all, and for whom.
It is not an idea generator and not an implementation shaper.
Its deliverable is an evidence-backed product decision, never a spec, plan, or design document.

Trigger it manually or when the request is genuinely high-ambiguity: the ask itself questions whether the idea deserves to exist.
When a request already assumes the product is worth building, this skill is the wrong door - the ambiguity lives in requirements (design-intake), not in the product's reason to exist.

## Decision order

1. **State the real problem.** What is painful today, for whom, and what it costs them. Name the status quo workaround people already live with; "there is no solution" usually means the pain is not strong enough to act on.
2. **Challenge the premise.** Is this the right problem? Would doing nothing be tolerable? Is the stated problem a proxy for a different one? A wrong premise answered perfectly is still wrong.
3. **Test demand reality.** Interest is not demand: waitlists, compliments, and enthusiasm are free. Demand is behavior - paying, expanding usage, building workflow around the thing, panicking when it breaks. Name the strongest actual evidence and label its strength honestly.
4. **Name the user.** Not a category or a demographic; a specific person or role with a specific consequence. If the user cannot be named, say so - that is a finding, not a gap to fill with generality.
5. **Find the narrowest wedge.** The smallest version someone would genuinely use or pay for soon, not after the platform is built. "We need the full platform first" is a finding that the value proposition is not yet clear, not a plan for a phased build-out.
6. **Check future-fit.** If the world changes in the direction it is already changing, does this become more or less essential? A rising tide every competitor can cite is not a thesis.

## Evidence discipline

Every claim carries its strength: **observed** (behavior, payment, usage you can point to), **reported** (someone told you, secondhand), or **hypothesized** (you believe it). A product decision resting on hypothesized demand says so in one line at the top.

Ask for evidence rather than accepting the pitch version; the second answer is usually more honest than the first. But this skill asks about the product's reason to exist, not about features or scope: once the build decision is made, further ambiguity belongs to design-intake, write-spec, and write-plan.

## Output

The product decision, stated in one of three forms:

- **Build**, with the named user, the evidence and its strength, the narrowest wedge, and the one premise most worth watching.
- **Do not build**, with the demand evidence that failed and what would change the verdict.
- **Not yet decidable**, with the missing evidence and the cheapest way to get it - usually one observation, not more analysis.

One concrete next action belongs in the output: the thing to do next in the world, not a strategy.

## Boundaries

This skill never interviews for requirement ambiguity once the product decision is made; that belongs to `design-intake`.
It never records requirements (write-spec), slices implementation (write-plan), or runs work.
It does not widen into feature brainstorming, visual exploration, or market research beyond what the product decision needs.
Follow-on design decisions belong to the design and planning owners, not here.
Where evidence must come from a live web surface, use the installed browser owner (chrome-devtools-axi) rather than an alternative.

## Finished

This skill is finished when the worth-building verdict is stated with its evidence and strength, the user is named or the failure to name them is recorded, the wedge is concrete, and the single next action is named.
