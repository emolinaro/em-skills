---
name: security-audit
description: Use when the security of an application as it exists must be audited - building the application model, enumerating the attack surface, and testing it against OWASP and STRIDE threat categories with qualified evidence and an independent challenge pass; static read-only audit is the portable core, with runtime evidence only when supplied by the caller or a separately authorized `qa` run; read-only, it reports findings with severity and never fixes, never reviews a diff for general code quality (code-review), and never validates real-world product assumptions before a change ships (risky-changes).
---

# Security audit

Audit the security of a system as it exists: build the application model, enumerate the attack surface, test it against threat categories, qualify every piece of evidence, and challenge every finding independently.
The deliverable is a report of supported security findings, not a fix, not a diff review, and not a completion certificate.

Default mode is report-only, static, and read-only.
Applying a fix is a separate task under separate authorization, never performed by this audit.
This skill never pushes, opens a pull request, merges, or runs the delivery gate.

## Mechanisms

The portable core needs no external mechanism: the audit runs on repository commands and files - reading source, configuration, dependency manifests, and infrastructure definitions already in the repository.
No preflight is required for the static core.

One optional adapter exists for advisory context: `gh-axi` owns forge operations and may read dependency or advisory context from the forge, read-only.
Read its installed owner skill and command help before using it.
Preflight it, read-only:

```sh
command -v gh-axi && gh-axi --help >/dev/null 2>&1
```

When the preflight fails, skip the adapter, state the gap explicitly in the report - which dependency or advisory context was not consulted - and continue the static audit.
Never substitute another forge tool, never improvise network access, and never proceed as if the advisory context had been read.
Do not install, upgrade, or repair the mechanism here.

## Boundaries

This skill never audits a diff for correctness or general code quality; that is `code-review`.
It never validates real-world product assumptions before a change ships; that is `risky-changes`, and neither triggers the other.
It never executes target code or drives the product surface to obtain behavior evidence; that is `qa`, and runtime evidence enters only when the caller supplied it or a separately authorized `qa` run produced it.
It never writes tests (`test-driven-development`) or designs module interfaces (`codebase-design`).
It never runs the delivery gate, pushes, or publishes; that belongs to the delivery owner.
It never allocates or administers a worktree; that lifecycle belongs to the installed worktree owner.

## Phase 1: application model

Before any finding, map the application from its repository:

- Stacks, frameworks, and entrypoints: HTTP routes, queues, jobs, webhooks, CLI surfaces.
- Actors and trust levels: anonymous, authenticated, privileged, service-to-service, operator.
- Assets: credentials, personal data, payment state, tenant data, authority records.
- Boundaries: tenant isolation, network zones, privilege transitions, input validation edges.
- Security invariants the code claims to hold: authorization checks, session handling, secret handling.
- Deployment and configuration paths that affect any of the above.

Corroborate repository claims in callers and configuration rather than trusting comments.
A stack or invariant the repository does not establish is recorded as unknown, not assumed safe.

## Phase 2: attack surface census

Enumerate the concrete surface in scope, per entrypoint: public, authenticated, administrative, cross-tenant, upload, webhook, job, integration, and secret paths.
Record what was assessed and what was not; counts and route totals do not establish coverage.
A surface not censused is a named gap in the report, never an implicit pass.

## Phase 3: threat categories

Test the censused surface against both lenses, at minimum:

- OWASP Top 10: broken access control, cryptographic failures, injection, insecure design, misconfiguration, vulnerable dependencies, authentication failures, integrity failures, logging failures, server-side request forgery.
- STRIDE: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege.

The vulnerable-dependency category is tested only through advisory evidence read through the declared `gh-axi` adapter or supplied by the caller; without either, it is recorded as not assessed with that adapter gap.

For each category, either a tested area with evidence or an explicit not-assessed entry.
A category skipped is named in the report; none is silently dropped.

## Phase 4: evidence qualification

Every candidate finding separates three judgments:

- Severity: realistic attacker prerequisites and impact in this application, not a pattern name or a score alone.
- Confidence: how strongly the evidence supports the precise claim, with counterevidence stated.
- Evidence: static tracing through real code paths; runtime evidence supplied by the caller or produced by a separately authorized `qa` run; or an advisory read through the declared `gh-axi` adapter or supplied by the caller and matched to a reachable dependency.

Code tracing supports a finding; it cannot establish that a request succeeded or a service booted.
This audit never executes target code or drives the product surface to obtain evidence.
Record runtime evidence only when the caller supplied it or a separately authorized `qa` run produced it, and label it `runtime-supplied`.
Label each finding's evidence state - static, runtime-supplied, or advisory-corroborated - and never present one as another; advisory evidence enters only through the declared `gh-axi` adapter or caller-supplied input.
Do not apply blanket exclusions for development dependencies, availability attacks, or historical secrets; analyze attacker control and impact.
Never print or retain a raw credential, key, token, or personal-data value, credential-bearing file contents, or a history dump anywhere in the session, a quoted command, or the report; scope history searches by path or pickaxe, redact their output before it is shown, and report sensitive evidence only as a location with a masked indicator.
Missing hardening alone is a finding only with a concrete failure scenario.

## Phase 5: independent challenge

Challenge every surviving candidate before reporting.
When an already-authorized independent reviewer is available, give it the locations, the invariant, and the rubric without the producer's conclusion, and record its dissent or agreement.
Otherwise perform a separate skeptical pass, labeled `sequential challenge; independent agent unavailable`, that argues the finding away: legitimate behavior, existing mitigation, unreachable path, or intended trust decision.
Record dissent and assumptions.
Agreement by a second pass does not prove runtime behavior.

## Report

One finding per entry, in this order:

- Severity: high, medium, or low.
- File and line, or the configuration path.
- The risk as written: the attacker, the boundary crossed, and the impact.
- Confidence: how strongly the evidence supports the precise claim, with counterevidence stated.
- The evidence, with its qualified state, reduced to a location and masked indicator where it contains a credential, key, token, or personal-data value, and never raw credential-bearing file contents or a history dump.
- The repair direction, stated without implementing it; for an exposed secret, revocation or rotation first, with removal from history alone insufficient.

Lead the report with the coverage verdict - complete, partial, or not assessed - followed by scope and material gaps.
For an empty supported set say so exactly; never infer a clean result from absent evidence.
Follow the findings with a did-not-check list naming every category, surface, and adapter gap not covered, including any skipped advisory context.

## Finished

This skill is finished when the application model is stated, the censused surface is enumerated, every threat category is either tested or named as not assessed, the report leads with a coverage verdict of complete, partial, or not assessed followed by scope and material gaps, an empty supported set is stated exactly, every finding in the required order carries severity, location, risk as written, confidence with counterevidence, qualified evidence, and repair direction stated without implementing it, with revocation or rotation named first for an exposed secret; sensitive evidence appears only as a location and masked indicator; no raw credential, key, token, or personal-data value, credential-bearing file contents, or history dump is printed or retained in the session, a quoted command, or the report; history-search output is redacted before display; the did-not-check list names every uncovered category, surface, and adapter gap including any skipped advisory context; the independent challenge is recorded; and the worktree is unchanged.
