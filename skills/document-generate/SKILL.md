---
name: document-generate
description: Use when documentation must be written from scratch - researching the feature, module, or project in the repository and then producing reader-facing documentation in Diataxis shapes (tutorial, how-to, reference, explanation) with every claim traceable to code that was read; it writes documentation only and never publishes; not for judging whether existing documentation still matches reality (documentation-audit), not for recording a decided requirement (write-spec), and not for turning a decided specification into implementation slices (write-plan).
---

# Document generate

Write missing documentation for a feature, a module, or a whole project, after researching the repository.
The deliverable is documentation files in the repository's docs surface, in Diataxis shapes, with every claim traceable to code that was read.

This skill writes documentation files, including the smallest registration edit a documentation surface needs to reach a new document, and nothing else.
It never publishes: no commit is required of it, no push, no pull request, no delivery gate, and no merge.
Auditing existing documentation against reality is a different task; this skill does not make existing documentation true, it writes what is missing.

## Write authority

This skill writes documentation files in the repository's documentation surface, and may make the smallest edit that registers a new document where that surface already indexes its documents - a table of contents, a sidebar, an index, or a navigation manifest - provided the edit names the new document and changes nothing else.

Documentation navigation and registration files are documentation scope even when the repository keeps them as configuration.
Code, tests, product, build, CI, deployment, and non-documentation application configuration, `CHANGELOG.md`, generated release notes, generated files, the project's `AGENTS.md` or equivalent agent-instruction file, and anything else outside documentation scope are out of scope and never touched.

It reports what it wrote, what it deliberately left unchanged, and where a registration edit was made.
When the caller has not asked this skill to write, it stops at the documentation plan and reports it instead.

## Mechanisms

No external mechanism is required for the research or the writing: the work runs on repository reads - reading source, tests, configuration, and existing documentation with the project's own file tools - and writes documentation files through those same tools.
No preflight is needed.

## Boundaries

This skill never audits existing documentation against the code; that is `documentation-audit`, which reports gaps and never backfills.
It never records a decided requirement as a specification; that is `write-spec`.
It never turns a decided specification into implementation slices; that is `write-plan`.
It never runs the delivery gate, pushes, or publishes; that belongs to the delivery owner.
It never allocates or administers a worktree; that lifecycle belongs to the installed worktree owner.

## Research first

Research the whole before writing any part; documentation that describes half the feature is the failure this prevents.

1. Fix the scope: the feature, module, or project the caller named.
2. Map the structure: list the files, excluding generated and vendored trees.
3. Read the entry points: the manifest, the main entry files, the configuration, and the existing documentation.
4. Read each target entity end to end: implementation, tests, and the modules it depends on and that depend on it.
5. Build the concept map before writing: purpose in one sentence, the concepts a reader must understand, the public surface, dependencies and dependents, edge cases from tests, and the non-obvious design decisions.

State the research result as counts: files read, public surface items, concepts, and design decisions.
A claim that cannot be traced to something read is not written; a gap is named as not documented rather than guessed.

## Partition into Diataxis shapes

Decide per entity which shapes it needs; not every entity needs all four:

- Tutorial: learning-oriented, walks a newcomer from zero to a working result.
- How-to: task-oriented, assumes the basics and accomplishes one specific goal.
- Reference: information-oriented, complete and accurate description of the public surface.
- Explanation: understanding-oriented, explains why the design is what it is.

Produce the partition plan - entity by shape, marked new, inline, or not needed - before writing.
Confirm the plan with the caller when it would create more than five documents.

## Writing rules

- Reference: accuracy over elegance; every function, command, option, or endpoint carries types, defaults, and constraints pulled from code, never loosely paraphrased; examples are real ones that would run if copied.
- How-to: the title starts with "How to"; every step is an action with an exact command or edit; each guide carries a verification step and a troubleshooting entry when the task can fail.
- Tutorial: the reader sees something working within the first three steps; every step produces a visible change; a commonly failing step shows the error and its fix; the guide ends with what was built.
- Explanation: leads with the problem, not the solution; names the trade-offs and the alternatives considered; links to reference material rather than repeating it.
- Secrets: never write a credential-shaped value found while researching - a token, API key, password, private key, or a connection string with embedded credentials; write a masked placeholder naming its location and kind.
- Every document links to its neighbors in the other shapes, and a new document is reachable from the repository's documentation entry point within two hops.
- Write for a smart reader who has not seen the code; active voice, concrete nouns, short sentences.

## Self-review before reporting

Run every example and command in a disposable environment - a temporary HOME or an isolated copy - or resolve it without executing its mutating form, so no example changes this worktree.

Review each written document before reporting:

- Accuracy: every example runs as written, every described signature matches the code, every command produces the described output, and no credential-shaped value appears outside a masked placeholder naming its location and kind.
- Completeness: reference documents cover the whole public surface; how-tos cover the top tasks a reader would attempt; a tutorial reaches a working result.
- Shape: tutorial steps carry no reference material; reference carries no explanation of why.

Fix what fails this review in the documents themselves, then report.

## Report

Report the scope, the research counts, the partition plan, and then per document: its file, its shape, and one line on what it covers.
Follow with what was deliberately left unchanged - including any file outside the write authority - and the registration edits made.
End with any gap named as not documented, with the code location that a future pass would need.
The worktree contains documentation content and documentation-navigation edits only; nothing is committed, pushed, or published by this skill.

## Finished

This skill is finished when the research counts are stated, the partition plan is reported, every written document names its file, shape, and coverage, the report names what was deliberately left unchanged and every registration edit, every claim in the written documents is traceable to code that was read with gaps named as not documented, no credential-shaped value was written outside a masked placeholder, no file outside the write authority was touched, and nothing was committed, pushed, or published.
