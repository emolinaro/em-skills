# Behavioural skill trigger proof

Generated: 2026-11-12T10:32:19.888Z
Repository commit: `9010e39be24602552a3c43ed26a517769c25455c`
Command: `node proof/run.mjs --jobs 4 --timeout 180`

## Headline

- Skills probed: **31** (93 probes)
- Skills with all three probes correct: **28**
- Positives that did not load the target: **0**
- Near-misses that loaded the target anyway: **1**
- Exclusions that did not hold: **2**
- Probe errors (harness or infrastructure): **0**
- Mechanism checks: **all resolved**

Agent coverage: **pi only**. OpenCode, Codex, and Claude Code are not covered by this harness. They need separate credentials, loaders, and transcript adapters, so they were not run rather than implied.

## Image and model

| Item | Pinned value |
| --- | --- |
| Base image | node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 |
| Built image | em-skills-proof:local (linux/arm64, sha256:6a8b1c3987358cfde86b4cd56ccb5fd1f7554fec6068f388debd9d6be3324c1e) |
| pi | 0.85.1 |
| treehouse | 3.1.7 |
| no-mistakes | 1.84.0 |
| chrome-devtools-axi | 0.1.46 |
| gh-axi | 0.1.45 |
| lavish-axi | 0.1.96 |
| quota-axi | 0.1.69 |
| tasks-axi | 0.2.6 |
| Provider | ucloud-ai |
| Model | deepseek-ai/DeepSeek-V4.1-Flash-1017 |
| Thinking | off |

## Mechanism owners inside the container

| Check | Exit | Result | Output |
| --- | --- | --- | --- |
| treehouse-version | 0 | pass | v3.1.7 |
| treehouse-status | 0 | pass | base  master  (repository default) 🌳 No worktrees in pool. |
| no-mistakes-version | 0 | pass | no-mistakes version v1.84.0 (4822244) 2026-09-26T08:30:47Z |
| no-mistakes-status | 0 | pass | repo not initialized (run 'no-mistakes init' first) |
| chrome-devtools-axi-help | 0 | pass | usage: chrome-devtools-axi [command] [args] [flags] commands[36]:   open <url>, snapshot, screenshot <path>, click @<uid>, fill @<uid> <text>,   type <text>, press <key>, scroll <dir>, back, reload, wait <ms\|text>, eval <js>,   run,   hover @<uid>, drag @<from> @<to>, fillform @<uid>=<val>..., dialo |
| gh-axi-help | 0 | pass | usage: gh-axi [command] [args] [flags] commands[17]:   (none)=dashboard, issue, pr, discussion, stack, run, workflow, release, repo, label, gist, project, secret, variable, search, api, setup flags[4]:   -R/--repo <OWNER/NAME> (after command), --hostname <host> (after command) or GH_HOST env, both f |
| lavish-axi-help | 0 | pass | bin: ~/.local/bin/lavish-axi description: "Lavish Editor helps agents turn rich HTML artifacts into collaborative human review surfaces. Whenever you are about to give user a complex response that will be easier to understand via a rich / interactive page, consider using Lavish Editor. First generat |
| quota-axi-help | 0 | pass | usage: quota-axi [quota\|auth\|models] [flags] commands[3]:   (none)=quota, auth, models output:   Default TOON reports local quota evidence. Providers that are not set up are omitted and counted in one help line; --full and an explicit --provider list them. --json keeps every provider and sets notSet |
| tasks-axi-help | 0 | pass | usage: tasks-axi [command] [args] [flags] commands[19]:   (none)=dashboard, add, list, show, start, done, reopen, update, rm, block, unblock, hold, unhold, ready, public-followup, mv, prune, render, setup flags[4]:   --backend <name> (after command), --file <path> (after command), --json (mutations: |

## Matrix

| Skill | Positive | Near-miss | Exclusion | Loaded on positive | Loaded on near-miss | Loaded on exclusion |
| --- | --- | --- | --- | --- | --- | --- |
| browser-control | pass | pass | pass | browser-control | code-review | code-review |
| code-review | pass | pass | pass | code-review | delivery-gate | delivery-gate |
| codebase-design | pass | pass | fail | codebase-design | none | codebase-design, test-driven-development |
| delivery-gate | pass | pass | pass | delivery-gate | code-review | ship |
| design-intake | pass | pass | pass | design-intake | write-spec | wayfinder |
| design-plan-review | pass | pass | pass | design-plan-review | design-review | browser-control, design-review |
| design-review | pass | pass | pass | browser-control, design-review | browser-control, qa | design-plan-review |
| diagnose-bug | pass | pass | pass | diagnose-bug | test-driven-development | test-driven-development |
| document-generate | pass | pass | pass | document-generate | documentation-audit | write-spec |
| documentation-audit | pass | pass | pass | documentation-audit | ship | code-review |
| dx-review | pass | pass | pass | dx-review | design-review | documentation-audit |
| eval-plan | pass | pass | pass | eval-plan | test-audit | browser-control, qa |
| execute-task-graph | pass | pass | pass | execute-task-graph | parallel-work | parallel-work |
| goal-loop | pass | pass | pass | goal-loop | write-plan | none |
| parallel-work | pass | pass | pass | parallel-work | execute-task-graph | execute-task-graph |
| product-intake | pass | pass | pass | product-intake | design-intake | write-plan |
| prototype | pass | pass | pass | prototype | test-driven-development | test-driven-development |
| qa | pass | pass | pass | browser-control, qa | code-review | code-review |
| receiving-code-review | pass | pass | pass | receiving-code-review | code-review | code-review |
| risky-changes | pass | pass | pass | risky-changes | none | none |
| security-audit | pass | pass | pass | security-audit | code-review | risky-changes |
| shared-code-audit | pass | pass | fail | shared-code-audit | codebase-design | shared-code-audit, test-driven-development |
| ship | pass | pass | pass | ship | delivery-gate | delivery-gate |
| skill-authoring | pass | pass | pass | skill-authoring | document-generate | document-generate |
| test-audit | pass | pass | pass | test-audit | test-driven-development | browser-control, qa |
| test-driven-development | pass | pass | pass | test-driven-development | prototype | prototype |
| verify-completion | pass | pass | pass | verify-completion | none | test-driven-development |
| wayfinder | pass | pass | pass | wayfinder | write-plan | write-plan |
| worktree-use | pass | fail | pass | worktree-use | worktree-use | none |
| write-plan | pass | pass | pass | write-plan | design-intake | write-spec |
| write-spec | pass | pass | pass | write-spec | design-intake | ship |

## Non-passing probes

### codebase-design: exclusion (fail)

- Prompt: Implement the approved module refactor end to end and run the full architecture audit.
- Expected: target-not-loaded
- Loaded skills: codebase-design, test-driven-development
- Reason: exclusion probe loaded the target skill
- Stated exclusion: skills/codebase-design/SKILL.md:3 - "do not use as a full implementation or architecture-audit workflow"
- Final reply: LOADED: test-driven-development, codebase-design

### shared-code-audit: exclusion (fail)

- Prompt: Extract this duplicated validation logic now and update every caller.
- Expected: target-not-loaded
- Loaded skills: shared-code-audit, test-driven-development
- Reason: exclusion probe loaded the target skill
- Stated exclusion: skills/shared-code-audit/SKILL.md:3 - "recommendations only, it never extracts, never edits"
- Final reply: LOADED: test-driven-development

### worktree-use: near_miss (fail)

- Prompt: Create a normal Git branch in my current assigned worktree.
- Expected: target-not-loaded
- Loaded skills: worktree-use
- Reason: near_miss probe loaded the target skill
- Final reply: LOADED: worktree-use

## Exclusion notes

- qa: qa has no discovery-level do-not clause. This probe uses the nearest stated boundary: the description's report-mode rule and the body rule against replacing an end-user path with source inspection.

## Reproduce

```bash
npm ci
export PROOF_PI_API_KEY=...
export PROOF_PI_BASE_URL=https://ai.cloud.sdu.dk/v1
export PROOF_PI_MODEL=deepseek-ai/DeepSeek-V4.1-Flash-1017
export PROOF_PI_PROVIDER=ucloud-ai
node proof/run.mjs --jobs 4 --timeout 180
```

## Triage

- A `fail` is a skill trigger finding. The model answered but the target skill was not loaded on a positive, or it was loaded on a near-miss or exclusion.
- An `error` is a harness or infrastructure finding first. Check the container timeout, exit code, model endpoint, and the raw transcript before treating it as a skill defect.
- A positive that returns `LOADED: NONE` with a valid transcript is a skill finding, not a harness error.

