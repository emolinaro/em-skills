# em-skills

`em-skills` is a small personal skill set for pi, OpenCode, Codex, and Claude Code.
It gives each common intent one discoverable owner across five capability areas - the engineering core, planning and execution, experience review, evidence audits, and documentation and evaluation - and hands mechanism work to the independently installed owners below rather than vendored copies.
The checkout tracks `main`, so installed skills follow it.

## Design rules

- One intent has one owner in `registry.yaml`, and skill names describe capabilities, never vendors or personas.
- Portable descriptions begin with a concrete trigger and include the nearest exclusion.
- Each `SKILL.md` stays at or below 200 lines and 1,500 words, with optional references one hop from the body under `references/`.
- Deterministic checks belong in scripts, while skill prose carries judgment and decision points.
- A skill needing a mechanism names its axi owner and references the shipped owner skill; it never describes a home-grown alternative or duplicates the shim.
- Provenance stays in `sources.yaml` rather than consuming installed skill context, and review skills report by default and never mutate by implication.
- Push, pull-request creation, merge, deploy, destructive actions, and check waivers require an explicit human decision.

Treehouse is the sole worktree-lifecycle owner (the `worktree-use` skill teaches that boundary) and no-mistakes is the sole delivery-gate owner (the `delivery-gate` skill teaches that boundary); each calls the installed command directly.

## Mechanism owners

| Capability | Tool | Owner skill |
| --- | --- | --- |
| Browser navigation, interaction, and evidence | `chrome-devtools-axi` | `chrome-devtools-axi`; local guide: `browser-control` |
| Forge issues, pull requests, and remote state | `gh-axi` | `gh-axi` |
| Visual review surfaces and feedback | `lavish-axi` | `lavish` |
| Quota reads | `quota-axi` | `quota-axi` |
| Backlog state | `tasks-axi` | `tasks-axi` |

[The dotfiles repository](https://github.com/emolinaro/dotfiles) installs all five CLIs and their skill shims under `~/.agents/skills`; em-skills depends on that installation, only verifies it, and references the shims instead of copying their bodies - agent-agnostic CLIs usable from every supported agent, with no native tool adapter or startup hook required by this set.
The development-only proof fixture under `proof/` is the exception: it provisions the agents and mechanism owners inside a disposable test image so the behavioural proof is reproducible, and it is not part of the shipped skill set or its install path.

## Supported agents

The same `skills/<name>/SKILL.md` directory is symlinked into each selected user root; no settings, plugins, or startup hooks are installed, project roots are documented but are not an installer mode, and paths are relative to HOME or the project unless an environment override is set.

| Agent (`--agent`) | User-scope skill directory | Project-scope skill directory | Default installer scope | Notes |
| --- | --- | --- | --- | --- |
| pi (`pi`) | `~/.pi/agent/skills` or `$PI_CODING_AGENT_DIR/skills` | `.pi/skills`; `.agents/skills` in the project and ancestors | User, native pi root | Also reads `~/.agents/skills`. Project discovery requires trust. Unknown frontmatter is ignored. |
| OpenCode (`opencode`) | `~/.config/opencode/skills` or `$XDG_CONFIG_HOME/opencode/skills` | `.opencode/skills`; compatible `.agents/skills` and `.claude/skills` | User, native OpenCode root | Also reads shared user `.agents/skills` and `.claude/skills`. Unknown keys are ignored; metadata does not control invocation. |
| Codex (`codex`) | `~/.codex/skills` or `$CODEX_HOME/skills` | `.agents/skills` from the working directory through repository ancestors | User, Codex home | Also reads `~/.agents/skills`. Native prompt rendering verified both chosen user and project roots. Other spec metadata is not a portable behavior control. |
| Claude Code (`claude-code`; binary `claude`) | `~/.claude/skills` or `$CLAUDE_CONFIG_DIR/skills` | `.claude/skills` | User, Claude config root | Same directory layout. Has additional invocation/tool/model frontmatter that this repository forbids. Offline check verifies layout plus loader visibility from `claude --debug-file` skill-loading lines. |

Shared compatibility roots mean narrowing installation does not guarantee that only the selected agent can discover a skill; the installer deliberately uses each agent's own root so ownership and removal remain explicit.
Dated discovery evidence, read-time commands, scope limits, and loader-versus-layout verification: [docs/agent-discovery.md](docs/agent-discovery.md). Re-verify it after an agent upgrade; agent release numbers are not pinned in these docs.

## Install

Requires git and Bash 3.2 or newer, including stock macOS Bash, on a filesystem supporting symlinks; keep this checkout at a stable path while installed. Installing or removing skill links needs only Bash, while mechanism executables come from the separate dotfiles installation above.
No arguments selects all four agents; `--agent` accepts repeated selections, comma-separated names, and `all`, and an unknown or empty selection prints usage and fails before writing.

```sh
./install/skills
./install/skills list
./install/skills --check
./install/skills --uninstall
./scripts/verify-mechanisms
```

`install/pi` remains a thin compatibility alias for `install/skills --agent pi`; reinstallation leaves correct links untouched, and install preflights every selected destination and refuses existing foreign files, directories, or symlinks.
`--check` writes nothing, reports every missing or foreign skill with its agent name, fails on drift, and also runs `scripts/verify-mechanisms`, which checks Node.js 20 or newer, the five CLI `--help` commands, and the shipped shims under `~/.agents/skills`; neither check writes, installs, repairs, or makes network calls.
`list` (alias `--list`) prints the read-only inventory without writing: one row per skill per served agent root with the description read from the served SKILL.md frontmatter and a status of shipped, installed, missing, or stale, where pi, OpenCode, and Codex are reported against the shared `~/.agents/skills` root when it holds links into this release and otherwise against their native root when it exists on disk, Claude Code is reported against its native root, and a root that is absent on disk yields no rows, then the external tools and other entries that share the scanned roots with their resolved paths and sources; `--json` emits the same content as one machine-readable document, missing and stale rows are reported facts, and only `--strict` turns them into a non-zero exit (flags, statuses, and the exit-code rule in [docs/install.md](docs/install.md)).
`--uninstall` removes only symlinks resolving inside this checkout's `skills/`, including stale links, and leaves unrelated entries and config files intact; environment overrides must be absolute paths, with reinstall, refusal, and override details in [docs/install.md](docs/install.md).

## Using the skills

- "Fix this bug with a failing regression test before production code" fires `test-driven-development`, which owns test-first implementation.
- "Review this branch and report findings without changing anything" fires `code-review`, which owns read-only review; once the feedback arrives, `receiving-code-review` owns evaluating it.
- "Users see duplicate charges. Reproduce and diagnose the root cause before fixing it" fires `diagnose-bug`; the completion claim that follows belongs to `verify-completion`.

Five worked scenarios, including `document-generate` with `documentation-audit` and `write-spec` into the delivery gate: [docs/usage.md](docs/usage.md).

## Portability and developer validation

The portable frontmatter profile allows only `name` and `description`, both required strings from the [Agent Skills specification](https://agentskills.io/specification) - the discovery core used by all four agents - and lint scans installed content under `skills/` for harness names, agent config paths, native tool identifiers, and router/bootstrap dependencies, requiring operational browser, forge, visual review, backlog, and quota-read instructions to name the corresponding axi owner.
The full frontmatter profile, trigger rules, exemptions, and accepted false cases: [docs/lint-rules.md](docs/lint-rules.md). Provenance lives in `sources.yaml`, notices in `THIRD_PARTY_NOTICES.md`, and skill instructions must work when discovered and loaded directly on any supported agent.

Run the local gates with Node.js 20 or newer (bundled copies are committed under `dist/`, so no npm install is needed; rebuilding needs `npm ci` and `npm run build`):

```sh
./dist/lint-skills.js
./dist/test-discovery.js
npm test
./scripts/verify-mechanisms
```

`./dist/test-discovery.js` uses its own disposable HOME, verifies every link for all four agents, and on macOS runs each installed agent's offline loader check in an OS sandbox that denies network access and writes outside the temporary tree; unavailable pieces produce explicit not-verified results, never a claim of native loading.
Loader and layout evidence do not prove model activation: run the generated checklist in fresh sessions for each supported agent, or the containerised proof below for pi, before making that claim.
Hosted CI remains frozen; these are local gates. Options, loader details, tooling-suite isolation, and parser parity scope: [docs/developer-validation.md](docs/developer-validation.md).

### Containerised activation proof

For a behavioural proof on pi, `proof/` builds a pinned container image that carries the agent runtime and every mechanism owner, runs a positive, near-miss, and stated-exclusion prompt per skill in a fresh container, and records the load from the session transcript inside a throwaway HOME.
Run `npm ci`, set the `PROOF_PI_*` provider variables, then `node proof/run.mjs`; the exact commands, pinned versions, recorded matrix result, and agent coverage statement: [proof/README.md](proof/README.md). The harness is development-only and is not part of the install path.

## Add a skill

1. Choose one intent that is not already owned in `registry.yaml`.
2. Write positive and near-miss prompts before writing the skill body, and capture a no-skill baseline and pressure cases when the skill shapes behavior.
3. Add `skills/<name>/SKILL.md` with matching `name` frontmatter and a trigger-shaped description.
4. Keep deterministic work in scripts beside the skill and references one hop away.
5. Add exact provenance, license, imported ideas, local changes, and review date to `sources.yaml`.
6. Add exactly one registry record with positive prompts, near misses, and any deliberate project override.
7. Run lint, tooling tests, and the fresh-session discovery checklist.
8. Prove the skill on real work.

Flow diagrams for adding a skill, resolving an intent in a session, and changing the skill set: [docs/workflows.md](docs/workflows.md).

## Retire a skill

1. Confirm its intent has a proven replacement or is no longer wanted.
2. Run `./install/skills --uninstall` before removing its source directory.
3. Remove its registry and provenance entries without assigning the intent to two owners during transition.
4. Remove the skill directory, reinstall the remaining set, run lint, tooling tests, and discovery tests, and record the replacement evidence in the commit.

## Adoption boundary

This set replaces the vendored Superpowers and gstack collections only after each replacement has proven itself on real work.
Both collections stay installed until that evidence exists, and their always-on routers are retired only after the planning and execution replacements pass discovery and behavior tests.
What two measured comparison runs established across this set and both collections, with their limitations stated as limitations: [docs/evidence.md](docs/evidence.md).

## Not in this set

The following owners and follow-ups remain outside this set:

- Planning and discovery follow-up: retiring `using-superpowers` and the gstack router from active discovery, gated on the real-work behavior trials described under [Adoption boundary](#adoption-boundary).
- Memory and retrospective: `context-handoff`, `capture-learning`, and `retro` for durable handoff, evidence-backed learnings, and trend review.
- Specialist packs: opt-in iOS QA and repair, PDF inspection and creation, diagram generation, and motion design.

Merge, release, deploy, and canary workflows also remain separate, explicitly authorized operations rather than hidden extensions of `ship`.

## License

This project is licensed under the [MIT License](LICENSE). Upstream-derived material retains its original copyright and license notices; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [sources.yaml](sources.yaml).
