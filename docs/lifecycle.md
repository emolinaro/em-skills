# The work lifecycle

This page answers the question a newcomer has at any point of a piece of work: which skill do I invoke, and what does it give me back?
The stages run in the order work really happens, and each names its owner as `registry.yaml` records it, the condition that makes that owner the right choice, what comes back, and what normally follows.
The worked scenarios live in [usage.md](usage.md) and the flow diagrams for maintaining the set in [workflows.md](workflows.md); the README carries the [install path](../README.md#install), with [installer details](install.md) and the [design rules](../README.md#design-rules) close by.
Two skills are local guides to mechanisms owned elsewhere rather than stages of work: [browser-control](../skills/browser-control/) for browser navigation and evidence through `chrome-devtools-axi`, and [worktree-use](../skills/worktree-use/) for isolated checkouts through `treehouse`.

## Which one do I want?

| You say | Invoke | You get back |
| --- | --- | --- |
| "Is this idea worth building, and for whom?" | [`product-intake`](../skills/product-intake/) | A build, do-not-build, or not-yet-decidable verdict with its evidence, plus one next action |
| "This request is vague - what is actually decided?" | [`design-intake`](../skills/design-intake/) | One outcome per open point: asked, assumed with a reason, or stopped on |
| "We decided the requirements - record them." | [`write-spec`](../skills/write-spec/) | An executable spec: runnable acceptance checks, exclusions, open questions, provenance |
| "Turn the decided spec into a plan." | [`write-plan`](../skills/write-plan/) | Ordered vertical slices with blocking edges and exact per-slice validation |
| "This is bigger than one session and nobody knows the route." | [`wayfinder`](../skills/wayfinder/) | A decision-ticket map, resolved one ticket per session |
| "Design this module's interface and seam." | [`codebase-design`](../skills/codebase-design/) | The interface, seam, adapters, and rejected alternatives |
| "Try a throwaway version before we commit." | [`prototype`](../skills/prototype/) | A disposable artifact and a recorded verdict on its one question |
| "Score this interface plan before we build it." | [`design-plan-review`](../skills/design-plan-review/) | A per-dimension scorecard with what a 10 looks like for each gap |
| "This change touches billing, quotas, or provider data." | [`risky-changes`](../skills/risky-changes/) | Assumptions classified, realistic measurements, and the product decision made explicit |
| "Plan this paid evaluation before we spend." | [`eval-plan`](../skills/eval-plan/) | A preregistration and priced pilot behind two approvals - never the full run |
| "Implement this change." | [`test-driven-development`](../skills/test-driven-development/) | Every behavior landed red-green through a public seam |
| "Something broke - find the cause before fixing." | [`diagnose-bug`](../skills/diagnose-bug/) | A user-aligned reproduction, the root cause, and a regression-tested fix |
| "Review this diff and change nothing." | [`code-review`](../skills/code-review/) | Severity-ordered, evidence-backed findings |
| "A reviewer left comments - evaluate them." | [`receiving-code-review`](../skills/receiving-code-review/) | Each item accepted, rejected, or escalated with evidence |
| "QA this feature end to end." | [`qa`](../skills/qa/) | Defect evidence from the closest user surface, ranked by impact |
| "Does the live page match the design system?" | [`design-review`](../skills/design-review/) | Screenshot-backed visual findings and a did-not-check list |
| "How does a developer experience this CLI?" | [`dx-review`](../skills/dx-review/) | A persona-based scorecard with evidence states |
| "Audit this service's security." | [`security-audit`](../skills/security-audit/) | A coverage verdict and qualified findings, read-only |
| "Do these tests earn their keep?" | [`test-audit`](../skills/test-audit/) | Retirement candidates with evidence cards, deletions batch by batch |
| "Is this duplicated code worth extracting?" | [`shared-code-audit`](../skills/shared-code-audit/) | Ranked extraction recommendations with line accounting |
| "Write the missing documentation." | [`document-generate`](../skills/document-generate/) | Diataxis-shaped pages, every claim traceable to code that was read |
| "Is our documentation still true?" | [`documentation-audit`](../skills/documentation-audit/) | Findings naming each stale claim and its contradicting evidence |
| "Am I actually done?" | [`verify-completion`](../skills/verify-completion/) | The claim backed by fresh evidence, or the exact gap |
| "Prepare this for delivery, but stop before push." | [`ship`](../skills/ship/) | Green local gates, an advisory review, and a stop-boundary report |
| "Gate and publish this committed branch." | [`delivery-gate`](../skills/delivery-gate/) | The installed no-mistakes run's outcome - never a merge |
| "Execute this plan's task graph." | [`execute-task-graph`](../skills/execute-task-graph/) | Every task closed with fresh validation, frontier respected |
| "These independent items - run them side by side." | [`parallel-work`](../skills/parallel-work/) | Fan-out briefs and one reconciled, integrated result |
| "Run one loop until coverage hits the bar." | [`goal-loop`](../skills/goal-loop/) | A loop with an explicit contract that stops on its condition |
| "Add, split, or retire a skill in this set." | [`skill-authoring`](../skills/skill-authoring/) | One intent with one owner, discovery pressure-tested, provenance exact |
| "Which skills are installed where?" | [`skills-inventory`](../skills/skills-inventory/) | The installer's read-only catalogue, never a repair |
| "Open this page and capture evidence." | [`browser-control`](../skills/browser-control/) | Navigation, screenshots, console and network evidence, through `chrome-devtools-axi` |
| "I need an isolated checkout." | [`worktree-use`](../skills/worktree-use/) | The `treehouse` boundary explained: use the slot you were given |

## 1. An idea that is not yet decided

Nothing is decided and no skill has fired; the open question picks the door.
If the question is whether the idea deserves to exist and whom it serves, the next stage is [`product-intake`](../skills/product-intake/); if the build is already assumed and the requirement is what is open, it is [`design-intake`](../skills/design-intake/).
When the request is unambiguous, no skill fires at all: design-intake's proceed-as-asked outcome exists to say so and get out of the way, and ordinary one-turn work needs no owner.

## 2. Deciding whether to build it

You are here when the ask itself questions whether the idea is worth building, and for whom - product strategy, demand evidence, the narrowest wedge - not how to build it.
[`product-intake`](../skills/product-intake/) owns the product-strategy intent: it challenges the premise, tests demand reality, names the user, and finds the narrowest wedge, and it never widens into an implementation shaper.
What comes back: a build, do-not-build, or not-yet-decidable verdict, each with the strength of its evidence, plus one concrete next action in the world.
What comes next: [`design-intake`](../skills/design-intake/) when the verdict is build; a do-not-build or not-yet-decidable verdict ends here with its named next action.

## 3. Resolving ambiguity into a decided requirement

You are here when a new request is not yet decided or scoped, and the ambiguity must be resolved before any spec, plan, or implementation starts.
[`design-intake`](../skills/design-intake/) owns the initial-clarification intent: it reads what the request and the repository already answer, applies the question test and the escalation test, and interviews at the minimum depth the decision needs.
What comes back: exactly one outcome per open point - proceed as asked, proceed with a recorded assumption, or stop for a human-only decision - plus an interview report naming what was asked and why.
What comes next: [`write-spec`](../skills/write-spec/) records the decided requirement.

## 4. Recording the decided requirement

You are here when the requirement is decided and needs recording, not interviewing.
[`write-spec`](../skills/write-spec/) owns the executable-specification intent: it records decisions that exist, never makes them, and treats ambiguity in its input as a defect to surface rather than smooth over.
What comes back: a decided requirement, acceptance criteria that are checks you can run, explicit exclusions, open questions with their consequences, and provenance on every decision as human statement, evidence, or agent assumption.
What comes next: [`write-plan`](../skills/write-plan/) turns the spec into an ordered plan; the spec is the artifact parallel and planned execution consume.

## 5. Turning the requirement into an ordered plan

You are here when the spec is decided and the work needs an ordered, verifiable path to finished work.
[`write-plan`](../skills/write-plan/) owns the implementation-plan intent: vertical tracer-bullet slices with blocking edges, never re-deciding the spec and recording decisions as names, signatures, formats, and values rather than bodies of code.
What comes back: a destination line, global constraints, ordered slices, the interfaces each slice produces for its successors, and the exact per-slice validation that can fail.
What comes next: [`execute-task-graph`](../skills/execute-task-graph/) drives the graph; slices with no edges between them may go to [`parallel-work`](../skills/parallel-work/).

## 6. Designing an interface or module boundary

You are here when the shape of a module is the open question - its smallest interface, its seam, its testability, how navigable the codebase is.
[`codebase-design`](../skills/codebase-design/) owns the module-design intent: deep modules behind small interfaces at clean seams, checked with the deletion, caller-knowledge, and test-surface tests.
What comes back: the module and behavior it owns, its proposed interface with errors and invariants, the seam location and each real adapter, the complexity hidden from callers, the public test surface, and rejected alternatives.
What comes next: [`prototype`](../skills/prototype/) pressure-tests the shape, or [`test-driven-development`](../skills/test-driven-development/) implements through the chosen seam.

## 7. Answering a design question with a throwaway

You are here when a disposable artifact can answer whether a logic or state model feels right or what an interface should look like.
[`prototype`](../skills/prototype/) owns the throwaway-prototype intent: one throwaway artifact answering one design question, with the question and the throwaway status stated at its top.
What comes back: the artifact run with the stakeholder or against stated evaluation criteria, and a recorded verdict with remaining uncertainty; only the validated decision carries into production work.
What comes next: [`test-driven-development`](../skills/test-driven-development/) implements the validated decision - the artifact itself is exempt from red-green.

## 8. Scoring a proposed interface plan

You are here when an interface plan exists on paper and implementation has not started.
[`design-plan-review`](../skills/design-plan-review/) owns the design-plan-scoring intent: eight dimensions scored 0 to 10 from the plan text, read-only, with the plan file left byte-for-byte unchanged.
What comes back: a scorecard where every sub-10 score states what a 10 looks like for this plan, findings citing their plan locations, and the list of unresolved decisions.
What comes next: the plan's owner revises it; the review never applies its own fixes.

## 9. Validating real-world assumptions

You are here when a proposed change affects APIs, external provider data, billing, pricing, quotas, or defaults - behavior whose assumptions unit tests cannot prove.
[`risky-changes`](../skills/risky-changes/) owns the risky-change-validation intent: assumptions marked supported, contradicted, or unverified with evidence, research before implementation, and 10 to 20 representative cases against the closest safe endpoint when authorization permits.
What comes back: the classified assumptions, the measurements, and the product decision obtained explicitly rather than hidden inside a code default.
What comes next: [`test-driven-development`](../skills/test-driven-development/) implements once the product decision is explicit; deployment verification waits for its own separate authorization.

## 10. Planning a paid evaluation

You are here when a paid evaluation is contemplated and nothing has been spent yet.
[`eval-plan`](../skills/eval-plan/) owns the paid-evaluation-plan intent: bars, arms, decoys, and stop rules preregistered first, then a zero-cost dry run, then two human approvals - the pilot cap and the full run.
What comes back: the preregistration, the dry-run result, and at most a priced three-items-per-arm pilot; it never spends before an approval and never runs the full paid evaluation.
What comes next: the caller runs the approved evaluation through the project's own harness.

## 11. Implementing

You are here when a feature, bug fix, refactor, or behavior change must be exercised through code.
[`test-driven-development`](../skills/test-driven-development/) owns the test-driven-development intent: no production behavior without an observed failing test first, through a public seam.
What comes back: every changed behavior with its observed red-green cycle, refactoring kept green, tautological tests rejected, and repository-level checks run and reported.
What comes next: [`code-review`](../skills/code-review/) inspects the diff; [`qa`](../skills/qa/) exercises the result end to end.

## 12. Diagnosing what is broken

You are here when a bug, regression, flaky behavior, or unexplained performance problem exists and the cause is unknown - not when the desired behavior is already specified.
[`diagnose-bug`](../skills/diagnose-bug/) owns the bug-diagnosis intent: no fix before reproduction through the closest end-user surface, one falsifiable hypothesis at a time, and escalation after three failed hypotheses.
What comes back: the user-aligned reproduction with captured evidence, the root cause traced backward from the bad value, a regression test observed failing for the diagnosed reason then passing, and temporary instrumentation removed.
What comes next: [`verify-completion`](../skills/verify-completion/) before any claim that it is fixed.

## 13. Reviewing the diff

You are here when a diff, branch, or work in progress must be inspected for correctness and production risk without changing it.
[`code-review`](../skills/code-review/) owns the advisory-code-review intent: read-only by default, on the standards and specification axes plus a production-risk pass over the complete diff.
What comes back: findings in severity order, each with severity, location, trigger condition, impact, evidence, and repair direction - never an implemented fix - plus open questions and a coverage summary.
What comes next: [`receiving-code-review`](../skills/receiving-code-review/) evaluates the findings when fixes are requested.

## 14. Receiving that review

You are here when code-review feedback has arrived and must be evaluated or applied, especially when a suggestion is unclear or technically questionable.
[`receiving-code-review`](../skills/receiving-code-review/) owns the review-feedback-reception intent: feedback as technical input to verify against the codebase, never a command and never a social-performance exercise.
What comes back: every item classified - accept, reject, needs clarification, or needs a human decision - with evidence; authorized fixes applied one coherent item at a time and re-checked; pushback where the suggestion is wrong for the supported stack.
What comes next: re-review of the resulting diff, then [`verify-completion`](../skills/verify-completion/).

## 15. Exercising the product end to end

You are here when a feature or bug must be driven through the closest end-user surface - browser, device, CLI, public API, or worker - with reproducible evidence.
[`qa`](../skills/qa/) owns the user-surface-qa intent: report mode by default, the real surface rather than source inspection or a narrow unit test, and the whole visible surface inspected.
What comes back: findings ranked by user impact and confidence, each with reproduction steps, expected and actual behavior, and captured visual, console, or network evidence, plus passed scenarios and environmental limits.
What comes next: a defect whose cause is not already demonstrated goes to [`diagnose-bug`](../skills/diagnose-bug/); fix mode, only when explicitly requested, changes production behavior through [`test-driven-development`](../skills/test-driven-development/).

## 16. Judging the live interface

You are here when an interface that exists must be judged against its design source of truth - visual hierarchy, spacing, consistency, and interaction quality.
[`design-review`](../skills/design-review/) owns the live-design-audit intent: judgment from real screenshots and extracted values, calibrated against the project's design system, read-only by default.
What comes back: findings with severity, page and location, the claim about what the eye is shown, the captured evidence, and the violated principle - plus an explicit did-not-check list.
What comes next: fixes under separate authorization, verified by before-and-after re-capture from the same state and viewport.

## 17. Judging the developer experience

You are here when the experience of a developer facing an API, CLI, SDK, or documentation must be judged.
[`dx-review`](../skills/dx-review/) owns the developer-experience-review intent: a persona named from evidence, six dimensions scored 0 to 10, and every score's evidence state marked tested, read, or inferred.
What comes back: the scorecard, findings in severity order naming the persona's friction, a boomerang comparison when a prior plan-mode review exists, and a did-not-test list.
What comes next: fixes are separate explicit authorization; the report is never a completion certificate.

## 18. Auditing security

You are here when the security of an application as it exists must be audited.
[`security-audit`](../skills/security-audit/) owns the application-security-audit intent: the application model, the attack-surface census, OWASP and STRIDE threat categories, evidence qualification, and an independent challenge pass - static and read-only, with runtime evidence only when supplied by the caller or a separately authorized `qa` run.
What comes back: a coverage verdict first - complete, partial, or not assessed - then findings with severity, confidence, qualified evidence, and repair directions stated without implementing them.
What comes next: fixes are separate tasks under separate authorization.

## 19. Auditing the test suite for value

You are here when existing tests must be judged for what they earn and which test-only code they keep alive.
[`test-audit`](../skills/test-audit/) owns the test-suite-value-audit intent: the low-value catalog shortlisted mechanically, the retention bar applied, and a complete evidence card read before any verdict.
What comes back: retirement candidates grouped by owning boundary with evidence cards and retire-or-retain verdicts, rewrite and extend recommendations handed to the owning test author, and deletion batches proposed one at a time.
What comes next: an approved batch is applied and validated; this skill never writes or rewrites a test.

## 20. Finding worthwhile shared-code extractions

You are here when recent work may hold duplication worth extracting.
[`shared-code-audit`](../skills/shared-code-audit/) owns the shared-code-extraction-audit intent: verified caller locations, concrete reliability benefit, and net code saved, all proven rather than assumed.
What comes back: ranked recommendations with the copies, the divergence evidence, the line accounting, the smallest helper, and the migration sequence; candidates rejected as DRY aesthetics and work already underway named separately.
What comes next: adopted extractions are implemented through the normal owners; this skill never extracts and never edits.

## 21. Writing the missing documentation

You are here when documentation must be written from scratch.
[`document-generate`](../skills/document-generate/) owns the documentation-authoring intent: research the whole before writing any part, partition into Diataxis shapes, and trace every claim to code that was read.
What comes back: tutorial, how-to, reference, and explanation pages as the partition plan needs, with research counts and the smallest registration edits - documentation files only, nothing committed, pushed, or published.
What comes next: [`documentation-audit`](../skills/documentation-audit/) checks the pages against reality once they can drift.

## 22. Checking the documentation against reality

You are here when existing documentation may no longer match what the code and configuration actually do.
[`documentation-audit`](../skills/documentation-audit/) owns the documentation-truth-audit intent: every documented claim verified against a command that ran, a file read, or a test result - never against the prose agreeing with itself.
What comes back: findings naming the claim as written, the evidence that contradicts it, the severity, the side that appears right, and the smallest correction; edits only when fixes are explicitly asked for.
What comes next: the smallest correction to confirmed findings, then the verification command that produced the finding is rerun.

## 23. Verifying the completion claim

You are here when work is about to be called complete, fixed, correct, or passing.
[`verify-completion`](../skills/verify-completion/) owns the completion-verification intent: no completion claim without fresh verification evidence from the proving command run after the final change.
What comes back: the exact claim, the evidence that proves or bounds it, and the verified result or the actual gap, without optimistic wording.
What comes next: [`ship`](../skills/ship/) prepares the delivery, or [`delivery-gate`](../skills/delivery-gate/) runs it - neither is authorized by the claim itself.

## 24. Preparing for delivery, stopping short

You are here when completed local work needs formatter, lint, test, documentation, and advisory-review preflight.
[`ship`](../skills/ship/) owns the delivery-preflight intent: the repository's configured gates in order, a read-only code-review pass over the complete branch diff, and a stop before any push, pull request, merge, or deploy.
What comes back: the exact head and working-tree state, the commands run and their outcomes, documentation decisions, and review findings with resolutions.
What comes next: [`delivery-gate`](../skills/delivery-gate/), once the human explicitly authorizes the gate-and-publish operation.

## 25. Delivering through the gate

You are here when the human explicitly authorizes installed no-mistakes to gate a committed feature branch and perform its configured publication steps.
[`delivery-gate`](../skills/delivery-gate/) is this set's guide to the gate-and-publish intent, whose owner in `registry.yaml` is the external no-mistakes CLI: no-mistakes is the sole delivery-gate owner, and this skill drives the installed command and never a reimplemented state machine.
What comes back: the authorized run's terminal outcome with the exact head, validation evidence, and publication result; no check is skipped without a human word approving that exact exception, and merge never happens through the gate.
What comes next: merge, release, deploy, and canary remain separate, explicitly authorized human decisions outside this set.

## 26. Work larger than one session

You are here when the work exceeds one session and the route to the destination is not yet known.
[`wayfinder`](../skills/wayfinder/) owns the multi-session-decision-map intent: a shared map of decision tickets, resolved one per session with verifiable evidence, and a cleared region that is not reopened without cause.
What comes back: the map with its destination, open and resolved tickets, route notes, and - at the exit condition - a recorded handoff to planning.
What comes next: [`write-plan`](../skills/write-plan/) slices the now-known route into an implementation plan.

## 27. Executing the ordered plan

You are here when a plan's task graph must be driven to done.
[`execute-task-graph`](../skills/execute-task-graph/) owns the task-graph-execution intent: ready-frontier scheduling, a fresh context per task, and the task's exact validation - never a re-derived ordering.
What comes back: every task closed with fresh validation, interfaces checked where they are consumed, and the plan's destination check passing end to end.
What comes next: review closeout, then the review and delivery stages as usual.

## 28. Running independent items side by side

You are here when a handful of items must run concurrently and be reconciled into one result.
[`parallel-work`](../skills/parallel-work/) owns the parallel-independent-work intent: the four-part independence test - no shared state, no ordering, no shared context, independent verification - then self-contained briefs and one fan-out.
What comes back: what each item returned, conflicts resolved explicitly, and one whole-suite validation run after integration - never a silent merge.
What comes next: review and delivery as usual.

## 29. Running one loop to a verifiable stop

You are here when a persistent autonomous loop with a verifiable stop condition is explicitly requested.
[`goal-loop`](../skills/goal-loop/) owns the persistent-goal-loop intent: one objective, constraints, exact validation commands, and a stop condition, run through the runtime's supported interface.
What comes back: a loop that stops for the documented reason, with drift corrected along the way and the final result independently checked.
What comes next: [`verify-completion`](../skills/verify-completion/) before any completion claim.

## 30. Maintaining the skill set itself

You are here when the set, not a piece of work, is the subject.
[`skill-authoring`](../skills/skill-authoring/) owns the skill-authoring intent - creating, editing, splitting, or retiring a skill through the registry-first, edit-ladder, pressure-test cycle; [`skills-inventory`](../skills/skills-inventory/) owns the skill-inventory intent - which skills exist, where each is installed, and what is stale or missing, read-only.
What comes back: one intent with one owner and pressure-tested discovery, and the installer's own listing table with statuses.
What comes next: the repository gates, then the flow diagrams in [workflows.md](workflows.md).

## 31. Where no skill applies

Some points of work have no owner, and forcing a skill onto them is ceremony:

- Branching, committing, and ordinary Git hygiene: no skill owns them. [`worktree-use`](../skills/worktree-use/) covers only the isolated-checkout lifecycle that `treehouse` owns, and creating a normal branch in your assigned worktree is that intent's named near miss.
- Reading and exploring a codebase with no decision pending: no skill; vague exploration is a named non-goal of [`goal-loop`](../skills/goal-loop/), and source-only review is a named near miss of [`browser-control`](../skills/browser-control/).
- Merge, release, deploy, and canary workflows: explicitly outside this set, as separate, explicitly authorized operations rather than hidden extensions of [`ship`](../skills/ship/).
- A human decision itself: no skill makes one. [`design-intake`](../skills/design-intake/) stops on human-only questions, [`risky-changes`](../skills/risky-changes/) asks for product-owner approval, and the delivery gate waits for its explicit authorization.

## When two skills look alike

The pairs below are the ones a reader cannot separate from the catalog alone; in each, the opening sentence names the deciding question and the sentence after it names the winner.

**[`product-intake`](../skills/product-intake/) or [`design-intake`](../skills/design-intake/)?** The question decides the door. If the ask questions whether the idea deserves to exist - demand evidence, who the user is, the narrowest wedge - `product-intake` wins; when a request already assumes the product is worth building, `product-intake` is the wrong door and `design-intake` owns the requirement ambiguity. Each names the other as its boundary.

**[`design-intake`](../skills/design-intake/) or [`write-spec`](../skills/write-spec/)?** Whether the requirement is decided. A request that is still vague goes to `design-intake`, which resolves the ambiguity before anything is written; `write-spec` wins only when the decisions already exist - it records what was decided and treats an undecided input as a defect to send back.

**[`write-spec`](../skills/write-spec/) or [`write-plan`](../skills/write-plan/)?** Recording versus ordering. The decided requirement goes to `write-spec`, which records decisions that exist and whose near misses are design-intake, ship, and delivery-gate; `write-plan` excludes the recording ask by name and wins once the spec exists, ordering slices with blocking edges and never re-deciding the requirement.

**[`wayfinder`](../skills/wayfinder/) or [`write-plan`](../skills/write-plan/)?** Size and route. Work larger than one session whose route is not yet known goes to `wayfinder`, whose map resolves one decision ticket per session; a decided spec with a known route goes to `write-plan`. `wayfinder` hands off to `write-plan` at its exit condition, and each names the other as its near miss.

**[`codebase-design`](../skills/codebase-design/) or [`write-plan`](../skills/write-plan/)?** The shape of one interface versus the order of many slices. `codebase-design` wins when the open question is a module's smallest interface, its seam, or its real adapters; `write-plan` wins once that shape is decided and the question is ordering and validation - the plan records a seam's name and signature and says which slice establishes a new seam, without designing it.

**[`prototype`](../skills/prototype/) or [`test-driven-development`](../skills/test-driven-development/)?** Production intent. A throwaway artifact answering one design question goes to `prototype`, which states that TDD does not apply to the throwaway artifact itself; production code goes to `test-driven-development`, which requires an observed failing test before any behavior lands. Each is the other's near miss in the registry.

**[`diagnose-bug`](../skills/diagnose-bug/) or [`qa`](../skills/qa/)?** A known failure versus an unexercised surface. A specific observed problem with an unknown cause goes to `diagnose-bug`, which reproduces before fixing; driving the product to discover what breaks goes to `qa`, whose fix mode calls `diagnose-bug` when a found defect's cause is not already demonstrated.

**[`design-review`](../skills/design-review/) or [`design-plan-review`](../skills/design-plan-review/)?** Whether the thing exists. A rendered interface goes to `design-review` for judgment from real screenshots; a plan that has not been built goes to `design-plan-review` for a scored, read-only review. Each names the other as its nearest exclusion.

**[`code-review`](../skills/code-review/) or [`delivery-gate`](../skills/delivery-gate/)?** Advisory versus authorized publication. A request to review or validate goes to `code-review`, which is read-only and never implies publication; `delivery-gate` wins only after an explicit human authorization to gate and publish - a review request is never that authorization, and `code-review` hands off only then.

**[`documentation-audit`](../skills/documentation-audit/) or [`document-generate`](../skills/document-generate/)?** Stale versus missing. Existing documentation that may have drifted goes to `documentation-audit`, which reports the gaps and never backfills; missing documentation goes to `document-generate`, which researches and writes it - generate never audits, and audit never generates.

**[`test-audit`](../skills/test-audit/) or [`test-driven-development`](../skills/test-driven-development/)?** Judging versus writing. Writing a new test under red-green belongs to `test-driven-development`; judging whether existing tests earn their keep belongs to `test-audit`, which reports retirement candidates with evidence cards and never writes or rewrites a test.

**[`verify-completion`](../skills/verify-completion/) or [`qa`](../skills/qa/)?** The claim versus the surface. `qa` owns exercising the product through its real surface and reporting what it finds; `verify-completion` owns the moment before a completion claim - it demands fresh evidence for the exact claim, and for a user-facing fix it includes rerunning the closest end-user path.

**[`execute-task-graph`](../skills/execute-task-graph/) or [`parallel-work`](../skills/parallel-work/)?** Edges versus independence. Ordered work with blocking dependencies goes to `execute-task-graph` along its ready frontier; items that pass all four independence tests go to `parallel-work`, and `execute-task-graph` defers frontier fan-out judgements to it rather than widening its own frontier into concurrency.

## What the catalog hides

Three composition rules hold across the whole set, and none of them is visible in a per-skill listing:

- **No skill answers a finding raised by its own work.** Every review and audit reports findings and stops; the fix is a separate, explicitly authorized task. [`code-review`](../skills/code-review/) hands its findings to [`receiving-code-review`](../skills/receiving-code-review/), [`design-plan-review`](../skills/design-plan-review/) never edits the plan it scores, [`test-audit`](../skills/test-audit/) hands rewrites to the owning test author, and [`security-audit`](../skills/security-audit/) states repair directions without implementing them.
- **Review is read-only unless fixes are explicitly asked for.** [`code-review`](../skills/code-review/), [`qa`](../skills/qa/), [`design-review`](../skills/design-review/), [`dx-review`](../skills/dx-review/), [`documentation-audit`](../skills/documentation-audit/), [`test-audit`](../skills/test-audit/), and [`security-audit`](../skills/security-audit/) all default to report mode, and each names editing as separate explicit authorization.
- **Delivery needs an explicit human approval.** The gate-and-publish intent is owned by the installed `no-mistakes` CLI, not by this set: [`ship`](../skills/ship/) stops before any push or pull request, and [`delivery-gate`](../skills/delivery-gate/) only teaches the installed gate's boundary and drives it after an explicit human request. Push, pull-request creation, merge, deploy, destructive actions, and check waivers require an explicit human decision, and no skill in this set makes one on the human's behalf.
