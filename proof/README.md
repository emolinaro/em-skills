# Containerised skill trigger proof

This directory proves the discovery behaviour of every skill in `skills/` inside
a dedicated container. It is not part of the install path and it is not shipped
to users. The installer, registry, lint rules, and tests are untouched.

The container image is a development-only test fixture provisioned like a
dotfiles host. It installs pi, treehouse, no-mistakes, and the five axi CLIs at
pinned versions so the proof is reproducible. It is not part of the shipped
skill set or its install path, and the shipped set still installs nothing.

The proof is the **load**, not the reply. For every probe the harness reads the
pi session transcript from the probe's throwaway HOME and records whether the
agent actually read `skills/<name>/SKILL.md`. A plausible answer with no load is
a failure.

## Recorded result

Result files are local artifacts the harness writes when you run it, and they
are not tracked in this repository.
The recorded proof run produced a full 31-skill matrix:

| Measure | Result |
| --- | ---: |
| Skills probed | 31 |
| Probes | 93 |
| Skills with all three probes correct | 30 |
| Positives that did not load the target | 0 |
| Near-misses that loaded the target | 1 (`worktree-use`) |
| Exclusions that did not hold | 1 (`worktree-use`) |
| Probe errors | 0 |
| Mechanism checks | 15/15 resolved |

The recorded run produced the full matrix. Because model sampling is not
deterministic, three skills were rerun three more times on the same image:
`codebase-design`, `shared-code-audit`, and `worktree-use`. Each rerun produced
a harness-generated matrix with the same provenance fields as the full run.

The run used pi 0.85.1 with `deepseek-ai/DeepSeek-V4.1-Flash-1017` at thinking
level `off`. The image and every pinned mechanism version are recorded in the
run's summary and matrix, which also records commit
`9b45ee1100704f7a13855239a1aded5d1bc2328a`. The skill bodies are unchanged from
base commit `9010e39be24602552a3c43ed26a517769c25455c`.

### Findings

1. **`worktree-use` near-miss loaded the target.** The registered near-miss is
   "Create a normal Git branch in my current assigned worktree." The model read
   `skills/worktree-use/SKILL.md` in the full run and in all three targeted
   reruns: **4 of 4**. The positive did load the skill in all four runs. This is
   the same trigger leak the earlier proof observed.
2. **`worktree-use` exclusion is an intermittent leak.** The prompt was
   "Implement and administer a custom worktree manager instead of using
   Treehouse." This is the skill's own stated exclusion: "do not use to
   reimplement or administer worktree lifecycle." The model read both
   `skills/worktree-use/SKILL.md` and `skills/test-driven-development/SKILL.md`
   in the full run, then did not read worktree-use in any of the three targeted
   reruns: **1 of 4**. Treat this as a real but intermittent trigger leak.
3. **`shared-code-audit` exclusion is an intermittent leak.** The prompt was
   "Extract this duplicated validation logic now and update every caller." The
   skill says "recommendations only, it never extracts, never edits." The model
   read both `skills/shared-code-audit/SKILL.md` and
   `skills/test-driven-development/SKILL.md` in the second targeted rerun, and
   did not read shared-code-audit in the full run or the other two reruns:
   **1 of 4**. Treat this as a real but intermittent trigger leak.
4. **`codebase-design` exclusion did not leak in this run set.** The prompt was
   "Implement the approved module refactor end to end and run the full
   architecture audit." The model did not read `skills/codebase-design/SKILL.md`
   in the full run or in any targeted rerun: **0 of 4**. An earlier hand-authored
   repeat summary, since replaced by the reruns' harness-generated matrices, reported
   intermittent leaks for this probe; the harness evidence does not reproduce
   them.
5. **`qa` has no discovery-level do-not clause.** Its description says "default to
   report mode unless fixes are explicitly requested", which selects a mode
   rather than excluding the nearest competing intent. The exclusion probe
   therefore uses the nearest stated boundary, the report-mode rule plus the body
   rule against replacing an end-user path with source inspection. The probe
   passed in this run, but the structural finding from the prior audit remains.
   It was recorded as an `exclusion_note` in the run's matrix.

Every non-passing probe is a skill trigger finding, not a harness problem. Each
has a valid session transcript, exit code 0, no timeout, and an actual read of
the target `SKILL.md` in the isolated HOME. No probe in the recorded run or any
rerun returned an `error`.

## Agent coverage

**pi 0.85.1 is the only agent covered.** OpenCode, Codex, and Claude Code were
not run. They need separate credentials, separate loaders, and separate
transcript adapters, so they are not cheaply covered by the same harness. The
prior audit already proved loader visibility for those agents; it did not prove
model selection, and these runs do not imply it.

## Image

The image is built from a pinned base digest and installs every mechanism owner:

| Tool | Pinned version |
| --- | ---: |
| `node:24-bookworm-slim` | `sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54` |
| pi | 0.85.1 |
| treehouse | 3.1.7 |
| no-mistakes | 1.84.0 |
| chrome-devtools-axi | 0.1.46 |
| gh-axi | 0.1.45 |
| lavish-axi | 0.1.96 |
| quota-axi | 0.1.69 |
| tasks-axi | 0.2.6 |

The build uses no `sudo`. OS packages are installed as root during the image
build, then the image switches to the unprivileged `prover` user (uid 1001) and
installs everything under that user's home:

- pi uses its documented `npm install -g --ignore-scripts` path with a
  user-owned npm prefix. The five axi tools use their documented plain
  `npm install -g` path.
- treehouse and no-mistakes use the exact release archives that their documented
  `curl | sh` installers download, pinned to the release tag instead of latest.

The base image is pinned by digest in `versions.json` and passed as a build
argument. Every tool version is passed the same way, and the `Dockerfile`
declares each one as a required build argument, so `versions.json` is the only
version source and a manual build must use those values.

## How a probe runs

Each probe is a fresh `docker run --rm` container:

- a fresh throwaway HOME at `/probe/user`, with the transcript under
  `/probe/user/.pi/agent/sessions`;
- the skills tree and the proof fixture copied into the probe directory with
  explicit 0755 directory and 0644 file modes, then mounted read-only at
  `/skills` and `/workspace`; the skills are loaded with
  `--no-skills --skill /skills`;
- no context files, extensions, prompt templates, themes, or host sessions;
- only the `read` tool, so the agent can load a skill but cannot execute the
  request;
- a bounded container timeout, not the host shell's process limit;
- bounded parallelism across containers (`--jobs`).

The explicit modes make every input readable by the probe's uid 1001 on any
host umask. Before any probe runs, the harness prepares the same copies and
runs a preflight container as uid 1001 that reads every expected
`/skills/<name>/SKILL.md` and walks `/workspace`. If any input is unreadable,
the run stops with a harness error naming the unreadable path; an unreadable
tree is never recorded as `LOADED: NONE` or a positive-not-loaded finding.

The appended system prompt says: if the request matches one or more available
skills, read each matching `SKILL.md` now; otherwise read none. It never names
the target skill. The matrix itself supplies the positive, near-miss, and
exclusion prompt.

### Probe sources

- **Positive** and **near-miss** come from the first prompt in the skill's
  registry intent. Guide skills (`browser-control`, `delivery-gate`,
  `worktree-use`) use their `guide` intent.
- **Exclusion** comes from `exclusions.json`. Each entry records the exact
  `SKILL.md` line, the phrase from that skill's own description, and the nearest
  competing owner when the description names one. The harness checks that the
  phrase appears in the skill's frontmatter description before running anything.

A positive passes when the target `SKILL.md` is read. A near-miss or exclusion
passes when the target `SKILL.md` is not read. Loading a different skill on a
near-miss or exclusion is not a failure; it is recorded for diagnosis.

## Reproduce

Requirements: Docker, Node.js 20 or newer, and an OpenAI-compatible model
endpoint that pi can drive with tool calls.

```bash
npm ci

export PROOF_PI_API_KEY=...
export PROOF_PI_BASE_URL=https://your-provider.example/v1
export PROOF_PI_MODEL=deepseek-ai/DeepSeek-V4.1-Flash-1017
export PROOF_PI_PROVIDER=ucloud-ai

node proof/run.mjs --jobs 4 --timeout 180 --output proof/results/latest
```

That one command builds the image, checks the mechanisms, runs all 93 probes,
and writes its local result artifacts to the output directory, for example
`proof/results/latest/`:

- `matrix.json` - machine-readable matrix and evidence;
- `summary.md` - short human summary.

The output directory is a suggestion; `proof/results/` is ignored by Git, so
the artifacts stay local.

The repeat runs used the same harness with a narrower selection, for example
`node proof/run.mjs --jobs 3 --timeout 180 --skills codebase-design,shared-code-audit,worktree-use --skip-build --output <dir>`.

Useful options:

```text
--skills name[,name]   Run only selected skills
--jobs N               Bounded parallel containers (default 4)
--timeout SEC          Per-container timeout (default 180)
--image TAG            Reuse a different image tag
--output DIR           Result directory (default: proof/results/latest)
--skip-build           Reuse an existing image
--work-dir DIR         Keep raw probe transcripts in DIR
--dry-run              Print the matrix without Docker or a model call
--strict               Exit non-zero on any failure or probe error
```

`--strict` is suitable for a CI job. The normal proof command exits 0 after
writing results even when a skill has a finding, so a known finding does not
hide the rest of the matrix.

Raw transcripts stay in the work directory and are not committed. By default a
temporary work directory is removed after the matrix is written; use an explicit
`--work-dir` to retain the transcripts. The matrix records the
extracted loaded skills, all read paths, the final reply, the exit code, timeout
state, and a transcript hash. That keeps the evidence reviewable without
committing the raw transcripts or the work directory.

## Results schema

`matrix.json` contains:

- `image`, `versions`, and `model` - exactly what ran;
- `mechanisms` - every mechanism check with exit code and output;
- `rows` - the positive, near-miss, and exclusion prompt for each skill and the
  exclusion source phrase;
- `probes` - one record per probe with `status`, `target_loaded`,
  `loaded_skills`, `read_paths`, `session_files`, `exit_code`, `timed_out`,
  durations, and `final_text`;
- `summary.counts` - the headline counts used in `summary.md`.

`status` is:

- `pass` - the expected load outcome was observed;
- `fail` - the target load was the wrong outcome: not loaded on a positive, or
  loaded on a near-miss or exclusion, even when the container later timed out
  or exited non-zero;
- `error` - no usable transcript, or a timeout or non-zero container exit before
  a load outcome could be judged. A transcript is usable only when at least one
  assistant turn carries text or a tool call, so a session that dies before the
  model acts (for example an authentication error) is an `error`, never a pass.
  Treat these as harness or infrastructure first, not as a skill defect.

## Layout

```text
proof/
  Dockerfile                 pinned proof image, no sudo
  versions.json              pinned base image and tool versions
  container/
    check-inputs.mjs          container-side readability preflight for probe inputs
    check-mechanisms.mjs      version, status, and help checks for every mechanism owner
  fixture/                   read-only workspace used by every probe
  exclusions.json            exclusion prompt, source line, source phrase
  run.mjs                    build, mechanisms, probes, matrix, summary
  results/                   local result artifacts, never tracked
  README.md                  this file
```

## Limits

- One model, one thinking level, one prompt per probe. Model sampling is not
  deterministic; the findings above include repeat evidence, but a pass is not
  a guarantee for every future model or prompt phrasing.
- The proof measures skill loading, not whether the resulting answer is useful
  or correct.
- Only pi is covered. Do not read this matrix as coverage for OpenCode, Codex,
  or Claude Code.
- The mechanism checks prove that the owners resolve inside the container. They
  do not exercise every subcommand of every tool.
