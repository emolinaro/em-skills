# Using the skills

Five worked scenarios showing which owner fires, why that one rather than its nearest neighbour, and what comes back.
Each scenario names the intent's owner in `registry.yaml`; the README carries the [install path](../README.md#install) and the [design rules](../README.md#design-rules).
The stage-by-stage map of which skill owns each point of a piece of work lives in [lifecycle.md](lifecycle.md).

## 1. Implement a change test-first

You say: "Fix this bug with a failing regression test before production code."
`test-driven-development` owns the test-driven-development intent: no production behavior lands before an observed failing test proves the test can detect the missing or broken behavior.
The nearest neighbour is `prototype`, which owns throwaway artifacts with no production intent; test-driven-development explicitly excludes that case.
What comes back: the failing test first, then the smallest production change that turns it green, refactored in place.
Good looks like: the test demonstrably fails on the pre-change code and passes after it, with no production behavior arriving before the red.

## 2. Review a branch, then receive its feedback

You say: "Review this branch and report findings without changing anything."
`code-review` owns the advisory-code-review intent: a read-only report across standards, specification, and production risk, with no edits, commits, or pushes.
The nearest neighbour is the delivery gate: a gate-and-publish run is a separately authorized operation, and code-review refuses to imply it.
When the reviewer's comments live on the forge, reading them goes through `gh-axi`, the mechanism owner for forge operations.
The counterpart for the other side of the review is `receiving-code-review`, which owns the review-feedback-reception intent: you say "A reviewer left these comments. Check them and implement only the sound ones", and feedback arrives as technical input to evaluate, not a command to apply.
What comes back: findings from code-review and an assessment plus selective implementation from receiving-code-review.
Good looks like: every finding traces to a specification or a real production risk rather than formatter trivia, and each accepted suggestion is verified against the codebase rather than applied blindly.

## 3. Write documentation, then audit it

You say: "There are no docs for the settings module. Read the code and tests, then write complete documentation in our docs directory."
`document-generate` owns the documentation-authoring intent: it researches the repository and writes reader-facing pages in Diataxis shapes with every claim traceable to code that was read.
The nearest neighbour is `documentation-audit`, which owns the documentation-truth-audit intent: it checks whether existing documentation still matches what the code and configuration do, reports the gaps, and edits only when explicitly asked.
What comes back: documentation files from document-generate, and a findings report naming stale claims and their contradicting sources from documentation-audit.
Good looks like: every generated claim names the code it came from, and every audit finding names the documented line and the reality that contradicts it.

## 4. Diagnose a bug, then claim completion honestly

You say: "Users see duplicate charges. Reproduce and diagnose the root cause before fixing it."
`diagnose-bug` owns the bug-diagnosis intent: no fix before reproduction, and the shortest trustworthy feedback loop runs through the end-user surface.
Browser reproduction and evidence capture go through `chrome-devtools-axi`, the mechanism owner for browser navigation and evidence.
The nearest neighbour is test-driven-development: it applies once the failure is understood and a fix is being implemented, not while the cause is still unknown.
Then you say: "The implementation is done. Verify everything before you tell me it is complete."
`verify-completion` owns the completion-verification intent: no completion claim without fresh verification evidence from the proving command run after the final change.
What comes back: a reproduced failure with captured evidence, a root cause traced backward from it, a fix that turns the loop green, and a completion statement backed by command output.
Good looks like: the reproduction runs the user's actual path rather than a synthetic proxy, and the completion claim states the exact command, its result, and any gap without optimistic wording.

## 5. Record a decided requirement, then gate its delivery

You say: "We just decided the requirements. Record them as an executable spec with runnable acceptance checks and explicit exclusions."
`write-spec` owns the executable-specification intent; `write-plan` owns the follow-up implementation-plan intent that turns a decided spec into vertical slices with blocking edges.
The nearest neighbour for both is `design-intake`: an undecided request needs interviewing first, and write-spec records decisions that already exist rather than making them.
Then you say: "Run no-mistakes on this committed feature branch and publish if every gate passes."
The gate-and-publish intent is owned by the installed `no-mistakes` CLI; the `delivery-gate` skill is this set's guide to that boundary and never reimplements the gate's state machine.
What comes back: a spec with acceptance checks, explicit exclusions, and provenance-marked decisions, then a gated branch whose push and pull request happen only inside the authorized run.
Good looks like: every decision carries its provenance as a human statement, evidence, or assumption, and nothing is published without an explicit human authorization and a green gate.
