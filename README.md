# em-skills

`em-skills` is a small personal skill set for pi, OpenCode, Codex, and Claude Code.
It keeps one discoverable owner for each common intent and composes with independently installed tools instead of copying their state machines.

This draft implements the Phase 0 safeguards, the Phase 1 engineering core, the Phase 2 planning and execution owners - `design-intake`, `write-spec`, `product-intake`, `write-plan`, `wayfinder`, `parallel-work`, and `execute-task-graph` - the Phase 3 wave-1 experience-review owners - `design-review`, `design-plan-review`, and `dx-review` - the Phase 3 wave-2 evidence-audit owners - `security-audit`, `test-audit`, and `shared-code-audit` - and the Phase 3 wave-3 documentation and evaluation owners - `document-generate` and `eval-plan` - recommended by the skills landscape review; the remaining Phase 2 retirement of the vendored collections stays in the roadmap below.

## Design rules

- One intent has one owner in `registry.yaml`.
- Skill names describe capabilities, never vendors or personas.
- Portable descriptions begin with a concrete trigger and include the nearest exclusion.
- Each `SKILL.md` stays at or below 200 lines and 1,500 words.
- Optional references sit one hop from the skill body under `references/`.
- Deterministic checks belong in scripts, while skill prose carries judgment and decision points.
- A skill needing a mechanism names its axi owner and references the shipped owner skill; it never describes a home-grown alternative or duplicates the shim.
- Provenance stays in `sources.yaml` rather than consuming installed skill context.
- Review skills report by default and never mutate by implication.
- Push, pull-request creation, merge, deploy, destructive actions, and check waivers require an explicit human decision.

Treehouse is the sole worktree-lifecycle owner.
The `worktree-use` skill teaches the authority boundary and calls the installed command directly without wrapping, vendoring, pinning, or patching it.

no-mistakes is the sole delivery-gate owner.
The `delivery-gate` skill teaches the invocation boundary and calls the installed command directly without copying its review, test, push, pull-request, or CI state machine.

## Mechanism owners

| Capability | Tool | Owner skill |
| --- | --- | --- |
| Browser navigation, interaction, and evidence | `chrome-devtools-axi` | `chrome-devtools-axi`; local guide: `browser-control` |
| Forge issues, pull requests, and remote state | `gh-axi` | `gh-axi` |
| Visual review surfaces and feedback | `lavish-axi` | `lavish` |
| Quota reads | `quota-axi` | `quota-axi` |
| Backlog state | `tasks-axi` | `tasks-axi` |

[The dotfiles repository](https://github.com/emolinaro/dotfiles) is the single installation path for all five CLIs and their skill shims under `~/.agents/skills`.
It installs `chrome-devtools-axi`, `gh-axi`, `lavish-axi`, `quota-axi`, and `tasks-axi` together with those shims.
The `lavish-axi` CLI's shim directory is named `lavish`, not `lavish-axi`.
em-skills depends on that installation and only verifies it. It never installs, upgrades, pins, or vendors these mechanisms.
The development-only proof fixture under `proof/` is the exception: it provisions the agents and mechanism owners inside a disposable test image so the behavioural proof is reproducible, and it is not part of the shipped skill set or its install path.
The existing shims are the discoverable owners; this set references them instead of copying their bodies.
These are agent-agnostic CLIs usable from pi, OpenCode, Codex, and Claude Code, with no native tool adapter or startup hook required by this set.

## Supported agents

The same `skills/<name>/SKILL.md` directory is symlinked into each selected user root.
No settings, plugins, or startup hooks are installed. Project roots are documented here but are not an installer mode.
Paths are relative to HOME or the project unless an environment override is set.

| Agent (`--agent`) | User-scope skill directory | Project-scope skill directory | Default installer scope | Notes |
| --- | --- | --- | --- | --- |
| pi (`pi`) | `~/.pi/agent/skills` or `$PI_CODING_AGENT_DIR/skills` | `.pi/skills`; `.agents/skills` in the project and ancestors | User, native pi root | Also reads `~/.agents/skills`. Project discovery requires trust. Unknown frontmatter is ignored. |
| OpenCode (`opencode`) | `~/.config/opencode/skills` or `$XDG_CONFIG_HOME/opencode/skills` | `.opencode/skills`; compatible `.agents/skills` and `.claude/skills` | User, native OpenCode root | Also reads shared user `.agents/skills` and `.claude/skills`. Unknown keys are ignored; metadata does not control invocation. |
| Codex (`codex`) | `~/.codex/skills` or `$CODEX_HOME/skills` | `.agents/skills` from the working directory through repository ancestors | User, Codex home | Also reads `~/.agents/skills`. Native prompt rendering verified both chosen user and project roots. Other spec metadata is not a portable behavior control. |
| Claude Code (`claude-code`; binary `claude`) | `~/.claude/skills` or `$CLAUDE_CONFIG_DIR/skills` | `.claude/skills` | User, Claude config root | Same directory layout. Has additional invocation/tool/model frontmatter that this repository forbids. Offline check verifies layout plus loader visibility from `claude --debug-file` skill-loading lines. |

See [the dated discovery evidence](docs/agent-discovery.md) for commands that resolve installed paths at read time, bundled files, shared-root details, scope limits, and the distinction between loader and layout verification. Re-verify this evidence after an agent upgrade; agent release numbers are not pinned in these docs.
Shared compatibility roots mean narrowing installation does not guarantee that only the selected agent can discover a skill.
The installer deliberately uses each agent's own root so ownership and removal remain explicit.

## Install

Requires git and Bash 3.2 or newer, including stock macOS Bash, on a filesystem supporting symlinks. Keep this checkout at a stable path while installed.
The skill-link installer requires no additional language runtime. Mechanism executables and their runtime dependencies come from the separate dotfiles installation above.
No arguments selects all four agents; `--agent` accepts repeated selections, comma-separated names, and `all`.
An unknown or empty selection prints usage and fails before writing.

```sh
./install/skills
./install/skills --check
./install/skills --uninstall

./install/skills --agent pi
./install/skills --agent opencode --agent codex
./install/skills --agent pi,codex,claude-code
./install/skills --agent all --check
./install/skills --agent claude-code --uninstall
./install/skills --help

# Standalone, read-only prerequisite verification:
./scripts/verify-mechanisms
```

`install/pi` remains a thin compatibility alias for `install/skills --agent pi`.
Default installation uses the user roots in the matrix, honoring the named environment overrides.
`OPENCODE_CONFIG_DIR` is an additional OpenCode config search path, not this installer's global destination; use `XDG_CONFIG_HOME` to relocate that destination.

Reinstallation leaves correct links untouched. Install preflights every selected destination and refuses existing foreign files, directories, or symlinks, including broken links.
`--check` writes nothing, reports every missing or foreign skill with its agent name, and fails on drift.
It also runs `scripts/verify-mechanisms`, which checks Node.js 20 or newer, that each of the five CLIs answers `--help`, and that each shipped shim has a readable `SKILL.md` under `~/.agents/skills`.
The standalone check and `--check` exit non-zero on missing CLIs, failed help commands, missing shims, or missing or outdated Node.js, name each failure, and point at the dotfiles repository for repair.
Neither check writes, installs, repairs, or makes network calls. Install and uninstall still manage only this checkout's skill links.
`--uninstall` removes only symlinks resolving inside this checkout's `skills/`, including stale links whose final source directory was removed; it reports unrelated entries left alone.
Empty skill roots and unrelated config files stay intact. Symlinked config-root components are refused so they cannot redirect writes or removals into another tree.
Config roots nested beneath a skill link planned by the same install are also refused before writing.
Environment overrides must be absolute paths (a leading `~/` is expanded); no config file is edited.

## Portability and developer validation

The repository's portable frontmatter profile allows **only `name` and `description`**, both required strings from the [Agent Skills specification](https://agentskills.io/specification).
This is the discovery core used by all four agents, not the union of everything a particular parser tolerates.
Names match their directory, use lowercase letters/digits with single hyphens, and are at most 64 characters.
Descriptions begin with `Use when` and are at most 1,024 characters.
Optional specification fields (`license`, `compatibility`, `metadata`) remain outside this deliberately minimal profile; provenance lives in `sources.yaml` and notices in `THIRD_PARTY_NOTICES.md`.
The experimental `allowed-tools` field and agent extensions such as `user-invocable`, `argument-hint`, `tools`, `model`, and invocation/hook controls are forbidden.
Agents may ignore fields they do not implement; this repository never depends on those fields for behavior.

Lint scans installed content under `skills/`, including descriptions, references, and helpers, for harness names, agent config paths, native tool identifiers, and router/bootstrap dependencies.
Ordinary English verbs such as read and write (including sentence-initial Read and Write) remain valid; agent-native tool identifiers do not.
Operational browser, forge, visual review surface, backlog, and quota-read instructions must name the corresponding axi owner in the body or reference containing them.
Lint reports `mechanism owner required: <tool>` for unnamed operations. The rules target operations and exempt recognized authorization prohibitions; a name in discovery frontmatter does not satisfy a body's ownership rule.
Enforcement pairs operational verbs with mechanism nouns: browser verbs such as open, navigate, go, click, fill, submit, capture, and take against browser-context nouns such as browser, web page, web flow, web site, web app, webpage, website, checkout, login, screenshot, and snapshot, and forge verbs such as read, list, merge, approve, label, assign, and reopen against forge, GitHub, GitLab, pull request, and issue.
Bare product nouns (page, form, link, tab, URL, field, button, sign-in) are deliberately not triggers because prose about server logs, configuration URLs, markdown links, page objects, migration or seed-file form data, and paper forms is not browser work; forge verbs that collide with local workflow prose (such as triage) require a forge noun to trigger.
A trigger needs an operational verb and a mechanism noun in one clause; four noun-anchored alternatives fire on the noun alone - "backlog state", "quota read(s)/reading(s)", a literal `gh` command reference (`gh pr`, `gh issue`, `gh api`, `gh run`, `gh repo`), and "browser for web" - because those phrases already name the mechanism. Clauses that forbid an action (do not, don't, must not, must never, should not, shall not, may not, cannot, never, stop before, pause before, does not authorize) are exempt. Lint checks the operational text before a prohibition and any comma tail marked with instead, but, rather, or alternatively, so "Never test against production, open the staging website instead." still requires chrome-devtools-axi. Plain comma lists of prohibited actions remain exempt. The exemption is lexical rather than semantic: a conditional cannot or may-not clause that forbids nothing is exempt the same way, and its comma tail is dropped when it lacks a recognized contrastive marker (see the accepted false negative below). URLs and dotted filenames do not split a clause.

The lint uses lexical matching with documented limits. An instruction whose verb and noun both fall outside these lists is not caught. Accepted false positive: "Check the server logs for browser errors." requires `chrome-devtools-axi` because "check" and "browser" match, even though the action concerns server logs. Accepted false negative: a conditional cannot or may-not clause can hide a following unnamed mechanism operation when its comma tail lacks a recognized contrastive marker, so "If the login form cannot be submitted, open the browser and reproduce the failure." and "The forge may not be reachable, so list the issues from the local mirror." pass without an owner, while the same clauses with an instead tail still require one. Known-limitation tests pin these boundaries. Further calibration cases are documented and tested as accepted boundaries without expanding or narrowing the matching rules.
Skill instructions must work when discovered and loaded directly on any supported agent.

The developer tools `tools/lint-skills.ts`, `tools/test-discovery.ts`, and the `node:test` suite require Node.js 20 or newer.
Bundled copies are committed under `dist/`, so running them does not require an npm install; rebuilding requires `npm ci` and `npm run build`.
This is a development-only requirement, separate from installing and using the skills.
Native discovery checks additionally use any installed agent binaries, as described below.

The YAML parsers in these tools reproduce the diagnostics, output shape, and exit codes of the tooling they replaced for well-formed `registry.yaml`, `sources.yaml`, and frontmatter input.
Parity for exotic malformed YAML - BOM-prefixed documents with nested first lines, typed and collection mapping keys, bigint-versus-float equality, year-0 leap days, and similar edge shapes - is out of scope and must not be claimed.

Run the local gates:

```sh
./dist/lint-skills.js
./dist/test-discovery.js
npm test
./scripts/verify-mechanisms
```

By default, `./dist/test-discovery.js` creates and removes its own temporary HOME, installs all four agents there, reports user and project roots, and verifies every link.
On macOS it also runs the installed pi bundled loader, OpenCode's offline listing, Codex's rendered skill catalog, and Claude Code's `--debug-file` skill-loading report in an OS sandbox that denies network access and writes outside the temporary tree, with credentials and inherited config overrides absent.
Claude Code runs without credentials and exits over missing authentication; the check reads its skill-loading debug lines instead and reports loader visibility only when the installed version writes parseable lines.
Unavailable binaries, missing pi bundled modules, an unparseable Claude Code debug log, or absence of the OS sandbox produce an explicit not-verified or layout-only result, never a claim of native loading.
A native loader that runs but misses a skill fails the check. No model prompts or paid calls are made.

```sh
# Fast portable layout gate, still using its own disposable HOME:
./dist/test-discovery.js --layout-only
# Read-only report for a specified HOME; no agent process is started:
./dist/test-discovery.js --home "$HOME" --project "$PWD"
# Include positive, near-miss, and explicit invocation prompts for manual testing:
./dist/test-discovery.js --checklist
```

The tooling suite isolates HOME and XDG directories for every installer command, strips inherited environment overrides, verifies unrelated skills/config files and idempotency, and tests collision and lint failures.
It requires the real dotfiles tools and shims, links the existing shim files into temporary HOME fixtures, and verifies both standalone and installer checks with the real CLIs.
Missing tools are simulated with PATHs that omit all mechanisms or a single selected executable; missing shims and failed help commands are also tested. No test makes package-manager calls or downloads, and no test writes into real user config directories.
On macOS, an OS sandbox also prevents test subprocesses from writing outside their temporary tree or using the network.
Loader and layout evidence do not prove model activation: run the generated checklist in fresh sessions for each supported agent before making that claim.
Hosted CI remains frozen; these are local gates.

### Containerised activation proof

Loader and layout checks do not prove model selection. For a behavioural proof on pi, `proof/` builds a pinned container image that carries the agent runtime and every mechanism owner, runs a positive, near-miss, and stated-exclusion prompt per skill in a fresh container, and records the load from the session transcript inside a throwaway HOME.

```sh
npm ci
export PROOF_PI_API_KEY=...
export PROOF_PI_BASE_URL=...
export PROOF_PI_MODEL=...
export PROOF_PI_PROVIDER=...
node proof/run.mjs
```

See [proof/README.md](proof/README.md) for the exact pinned versions, the full matrix, the committed result, and the agent coverage statement. The harness is development-only and is not part of the install path.

## Workflows

### Adding a skill

The one-owner rule is a decision at the start, not a cleanup at the end: an intent that is already owned is extended rather than duplicated.

```mermaid
flowchart TD
  A["new intent"] --> B{"already owned?"}
  B -- yes --> C["extend the existing owner"]
  B -- no --> D["write skills/NAME/SKILL.md"]
  D --> E["register in registry.yaml + sources.yaml"]
  E --> F["./dist/lint-skills.js"]
  F --> G["./dist/test-discovery.js"]
  G --> H["commit on a branch"]
```

### In a session

One intent resolves to exactly one skill, and mechanism work is handed to its owner rather than copied into the skill body.

```mermaid
sequenceDiagram
  participant H as Human
  participant A as Agent
  participant S as Skill set
  participant M as Mechanism owner
  H->>A: states the work
  A->>S: matches an intent from descriptions
  S-->>A: exactly one SKILL.md
  A->>M: hands off delivery, browser or forge work
  M-->>A: result
  A-->>H: outcome
```

### Changing the skill set

The set is a project like any other: local gates first, then the delivery gate, then the one step that is never automated.

```mermaid
flowchart LR
  B["feature branch"] --> T["lint + discovery + tests"]
  T --> N["no-mistakes gate"]
  N -- red --> B
  N -- green --> P["pull request"]
  P --> W{"human merge word"}
  W -- yes --> M["merged"]
  W -- no --> B
```

## Add a skill

1. Choose one intent that is not already owned in `registry.yaml`.
2. Write positive and near-miss prompts before writing the skill body.
3. Capture a no-skill baseline and pressure cases when the skill shapes behavior.
4. Add `skills/<name>/SKILL.md` with matching `name` frontmatter and a trigger-shaped description.
5. Keep deterministic work in scripts beside the skill and references one hop away.
6. Add exact provenance, license, imported ideas, local changes, and review date to `sources.yaml`.
7. Add exactly one registry record with positive prompts, near misses, and any deliberate project override.
8. Run lint, tooling tests, and the fresh-session discovery checklist.
9. Prove the skill on real work.

## Retire a skill

1. Confirm its intent has a proven replacement or is no longer wanted.
2. Run `./install/skills --uninstall` before removing its source directory.
3. Remove its registry and provenance entries without assigning the intent to two owners during transition.
4. Remove the skill directory and reinstall the remaining set.
5. Run lint, tooling tests, and discovery tests, then record the replacement evidence in the commit.

## Adoption boundary

This set replaces the vendored Superpowers and gstack collections only after each replacement has proven itself on real work.
Both collections stay installed until that evidence exists, and their always-on routers are retired only after the later planning and execution replacements pass discovery and behavior tests.

## Roadmap

The following owners and follow-ups remain outside this set:

- Planning and discovery follow-up: retiring `using-superpowers` and the gstack router from active discovery, gated on the real-work behavior trials described under [Adoption boundary](#adoption-boundary).
- Memory and retrospective: `context-handoff`, `capture-learning`, and `retro` for durable handoff, evidence-backed learnings, and trend review.
- Specialist packs: opt-in iOS QA and repair, PDF inspection and creation, diagram generation, and motion design.

Merge, release, deploy, and canary workflows also remain separate, explicitly authorized operations rather than hidden extensions of `ship`.

## License

This project is licensed under the [MIT License](LICENSE). Upstream-derived material retains its original copyright and license notices; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [sources.yaml](sources.yaml).
