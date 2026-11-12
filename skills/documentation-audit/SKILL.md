---
name: documentation-audit
description: Use when asked to check whether documentation still describes what the code and configuration actually do - pinned versions or release numbers, prerequisites and install steps, changed commands, flags, and paths, documented behavior contradicted by code or tests, drifted duplicates, and stale roadmaps or inventories; read-only by default, it reports findings rather than editing, and edits only when the caller explicitly asks for fixes; not for running a repository's own delivery documentation gate and not for reviewing a diff for correctness or production risk.
---

# Documentation audit

This skill audits documentation against the code, configuration, and tests it describes.
It is the gap between what the docs say and what the repository does.
It does not make documentation true by editing it; it reports the gaps.

Default mode is report-only.
Edit only when the caller explicitly asks for fixes, and then only the smallest corrections for confirmed findings.
Never edit `CHANGELOG.md` or any file the repository marks generated, in either mode.

Documentation can be wrong two ways: the text drifted from code that is right, or the code drifted from text that was right.
Never resolve this silently by rewriting the text to match the code.
Every finding names the side that appears right and the evidence for that verdict, so the wrong side is what gets fixed.

## Boundaries

This skill never runs a repository's delivery preflight or its documentation-update gate; that gate belongs to `ship`.
It never reviews a diff for correctness or production risk; that belongs to `code-review`.
It never invents or backfills missing documentation; that is `document-generate`, which researches the code and writes it.

## Inventory

Determine scope first: the whole repository, or the files a change touched plus the docs that describe the changed surface.

Inventory the documentation:

1. List the repository's maintained docs from its own instructions and entry points - README, docs directories, contribution guides - not a recursive scan that treats generated output and vendored material as documentation.
2. Exclude generated files, `CHANGELOG.md`, dependency trees, and build artifacts. The generator's input is the auditable text.
3. Read each in-scope file in full.
4. List every claim the documentation makes about the repository: a version, date, or release number; a prerequisite or install step; a command, flag, or path; a described behavior; an inventory or roadmap statement.

## Verify

Verify every inventoried claim against the repository, not against the prose.
A claim is verified only by a command that ran, a file that was read, or a test result - never by the prose agreeing with itself or with the reviewer.
If a claim cannot be checked, it lands in the did-not-check list, not a clean bill.

Audit checks, one finding per contradiction:

1. Pinned versions, dates, release numbers. Check every version, dated release, or build number in docs against the code and configuration that owns that number. Prefer a command that prints the current value, such as a package file, a version flag, or a manifest read; a pin that moves on every upgrade is a defect even when its number is current today.
2. Prerequisites and install steps. Run every step in a described setup path against the current repository state in a disposable environment - a temporary HOME or an isolated copy - or resolve each step without executing its mutating form; verify each named prerequisite is still required and sufficient, and that no newer requirement is missing from the docs.
3. Commands, flags, and paths. Execute or resolve each documented command, subcommand, flag, and file path against the current tree. Resolve each with a command - run help output, invoke with a safe no-op form, or stat the path - rather than assuming.
4. Documented behavior. Compare each described behavior against the code, configuration, and tests that implement it. A test failure or a configuration value contradicting the prose is a finding; when prose and tests disagree, decide which side is right and say which.
5. Duplicated statements. Find the same statement in two places and verify both against the repository and against each other. Identical claims that no longer agree with each other are one finding naming both locations and the smallest change that reunifies them.
6. Roadmaps and inventories. Check every statement that this repository contains, ships, or lacks a thing against the actual tree and configuration. An absent item still listed, or a shipped item still listed as missing, is a finding.

## Severity

- High: documentation directs the reader to run a command or path that does not exist, installs a prerequisite that is not required or misses one that is, or pins a release number that rots on every upgrade.
- Medium: documentation describes behavior the code, configuration, or tests contradict.
- Low: duplication that has drifted apart, or a roadmap item that has already shipped or been renamed.

## Report

One finding per entry, in this order:

- File and line.
- The claim as written.
- The evidence that contradicts it: the exact command, file read, or test result, not a paraphrase.
- Severity.
- The side that appears right, why, and the smallest correction.

Follow the findings with an explicit did-not-check list naming every scope the audit did not cover and every claim that could not be verified.
Silence must never be mistaken for coverage; an empty findings list with an empty did-not-check list claims the whole surface was verified.

When the caller has explicitly asked for fixes, apply the smallest correction to confirmed findings, leave every other side of every question unchanged, and rerun the verification command that produced the finding.

## Worked examples

- Version-pin shape: discovery evidence documented four agents' release numbers. Every agent upgrade invalidated the page even with every other check green; the durable fix removed the pinned numbers and recorded the verification command instead.
- Interpreter drift: a setup snippet told the reader to run a scripting-language interpreter the repository had already removed. Running the documented step as written failed; the fix made the docs match what a fresh reader would actually have to run.

## Finished

This skill is finished when every in-scope claim is either verified by evidence or listed in the did-not-check list, every finding names the side that appears right, and the worktree is unchanged unless fixes were explicitly requested.
