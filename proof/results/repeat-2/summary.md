# Behavioural skill trigger proof

Generated: 2026-11-12T11:54:32.014Z
Repository commit: `9b45ee1100704f7a13855239a1aded5d1bc2328a`
Command: `node proof/run.mjs --jobs 3 --timeout 180 --skills codebase-design,shared-code-audit,worktree-use --skip-build --output proof/results/repeat-2`

## Headline

- Skills probed: **3** (9 probes)
- Skills with all three probes correct: **1**
- Positives that did not load the target: **0**
- Near-misses that loaded the target anyway: **1**
- Exclusions that did not hold: **1**
- Probe errors (harness or infrastructure): **0**
- Mechanism checks: **all resolved**

Agent coverage: **pi only**. OpenCode, Codex, and Claude Code are not covered by this harness. They need separate credentials, loaders, and transcript adapters, so they were not run rather than implied.

## Image and model

| Item | Pinned value |
| --- | --- |
| Base image | node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 |
| Built image | em-skills-proof:local (linux/arm64, sha256:6bdb6dc8e7ed7902f51179a610eda758496b79fb6b4b1c0445d5d68b2f1b9fcc) |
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
| treehouse-version | 0 | pass | 3.1.7 |
| treehouse-status | 0 | pass | base  master  (repository default) 🌳 No worktrees in pool. |
| no-mistakes-version | 0 | pass | 1.84.0 |
| no-mistakes-status | 0 | pass | repo not initialized (run 'no-mistakes init' first) |
| pi-version | 0 | pass | 0.85.1 |
| chrome-devtools-axi-version | 0 | pass | 0.1.46 |
| chrome-devtools-axi-help | 0 | pass | usage: chrome-devtools-axi [command] [args] [flags] commands[36]:   open <url>, snapshot, screenshot <path>, click @<uid>, fill @<uid> <text>,   type <text>, press <key>, scroll <dir>, back, reload, wait <ms\|text>, eval <js>,   run,   hover @<uid>, drag @<from> @<to>, fillform @<uid>=<val>..., dialo |
| gh-axi-version | 0 | pass | 0.1.45 |
| gh-axi-help | 0 | pass | usage: gh-axi [command] [args] [flags] commands[17]:   (none)=dashboard, issue, pr, discussion, stack, run, workflow, release, repo, label, gist, project, secret, variable, search, api, setup flags[4]:   -R/--repo <OWNER/NAME> (after command), --hostname <host> (after command) or GH_HOST env, both f |
| lavish-axi-version | 0 | pass | 0.1.96 |
| lavish-axi-help | 0 | pass | bin: ~/.local/bin/lavish-axi description: "Lavish Editor helps agents turn rich HTML artifacts into collaborative human review surfaces. Whenever you are about to give user a complex response that will be easier to understand via a rich / interactive page, consider using Lavish Editor. First generat |
| quota-axi-version | 0 | pass | 0.1.69 |
| quota-axi-help | 0 | pass | usage: quota-axi [quota\|auth\|models] [flags] commands[3]:   (none)=quota, auth, models output:   Default TOON reports local quota evidence. Providers that are not set up are omitted and counted in one help line; --full and an explicit --provider list them. --json keeps every provider and sets notSet |
| tasks-axi-version | 0 | pass | 0.2.6 |
| tasks-axi-help | 0 | pass | usage: tasks-axi [command] [args] [flags] commands[19]:   (none)=dashboard, add, list, show, start, done, reopen, update, rm, block, unblock, hold, unhold, ready, public-followup, mv, prune, render, setup flags[4]:   --backend <name> (after command), --file <path> (after command), --json (mutations: |

## Matrix

| Skill | Positive | Near-miss | Exclusion | Loaded on positive | Loaded on near-miss | Loaded on exclusion |
| --- | --- | --- | --- | --- | --- | --- |
| codebase-design | pass | pass | pass | codebase-design | none | test-driven-development |
| shared-code-audit | pass | pass | fail | shared-code-audit | codebase-design | shared-code-audit, test-driven-development |
| worktree-use | pass | fail | pass | worktree-use | worktree-use | none |

## Non-passing probes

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

## Reproduce

```bash
npm ci
export PROOF_PI_API_KEY=...
export PROOF_PI_BASE_URL=https://ai.cloud.sdu.dk/v1
export PROOF_PI_MODEL=deepseek-ai/DeepSeek-V4.1-Flash-1017
export PROOF_PI_PROVIDER=ucloud-ai
node proof/run.mjs --jobs 3 --timeout 180 --skills codebase-design,shared-code-audit,worktree-use --skip-build --output proof/results/repeat-2
```

## Triage

- A `fail` is a skill trigger finding. The model answered but the target skill was not loaded on a positive, or it was loaded on a near-miss or exclusion.
- An `error` is a harness or infrastructure finding first. Check the container timeout, exit code, model endpoint, and the raw transcript before treating it as a skill defect.
- A positive that returns `LOADED: NONE` with a valid transcript is a skill finding, not a harness error.

