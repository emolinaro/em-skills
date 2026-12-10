# Changelog

## Unreleased

Documentation release adding `docs/lifecycle.md`, a stage-by-stage map for a newcomer at any point of a piece of work - which skill owns that point, what invoking it returns, and what normally comes next, from an idea that is not yet decided through delivery. The page opens with a "which one do I want" decision table, walks the stages in the order work happens naming each owning skill with its condition, return, and successor, separates the look-alike skill pairs with which one wins and why, names the stages where no skill applies so none is forced onto work that does not need one, and states the composition rules the catalog hides: a skill never answers a finding raised by its own work, review is read-only unless fixes are explicitly asked for, and delivery through the gate needs an explicit human approval. The README's "Using the skills" section and `docs/usage.md` each gained one line pointing at the page. Nothing about any skill, the installer, the registry, or the tooling changed; the release number carries the new documentation surface only.

## 0.3.3

Documentation release: the `skills-inventory` skill gains one section on rendering the same inventory as a Lavish table when the ask is visual or reviewable - the word lavish, a request for a board, a page, or something to annotate - through `lavish-axi`, the mechanism owner for visual review surfaces. The render is a presentation of the default catalogue from the skill's `scripts/inventory.sh` (equivalently, `install/skills list` without `--per-agent` or `--json`), not a second implementation; the shape and the `lavish-axi` preflight are documented in that skill section. Nothing else changed: no other skill, verb, installer, status meaning, or tooling, and the repository gained no flag, template, browser, or network dependency.

## 0.3.2

The default `list` catalogue (alias `--list`) shows each skill once, lists its serving agents together, and wraps its full description. Use `list --per-agent` for the audit table with one row per skill per agent, including its target and status.

## 0.3.1

Patch release correcting the inventory's root selection.

- `./install/skills list` and the `skills-inventory` skill now report pi, OpenCode, and Codex against the shared `~/.agents/skills` root whenever that root holds links into this release, so an installation that populates the shared root - such as a Home Manager dotfiles setup - is reported as installed there instead of as three native roots that do not exist, a wall of shipped rows, and the shared root's links mislabelled as external entries. A native root that exists while the shared root serves its agent produces no skill rows, and the unowned entries it holds stay in the external section.
- Per-agent native roots are now reported only when they exist on disk: an absent root produces no rows instead of shipped rows, and a present, correct link is never classified as shipped-not-installed. The standalone layout that installs into the per-agent native roots reports exactly as before, the status vocabulary, the interface, and the exit codes are unchanged, and the external-tools section keeps listing only entries this installer does not own.

## 0.3.0

Minor release adding a skills and tools inventory in both shapes: a listing verb on the installer and a skill that reports the same table inside an agent session. No existing skill, verb, or check changed behavior.

- Adds `./install/skills list` (alias `--list`) with `--json` and `--strict`: one read-only table from the real state, one row per skill per selected agent root, with the name, the one-line description read from the served SKILL.md frontmatter, the agent, the target path, and a status of shipped, installed, missing, or stale - where stale means a link in a served root this release does not contain, a link resolving outside the release tree, or a foreign path occupying a skill's target. A second section lists the external tools and other real entries that share the scanned roots, each with its resolved path and a provable source, and never claims ownership of them. The listing exits zero whenever it was produced, missing and stale rows are reported facts, and only `--strict` turns them into a non-zero exit. The existing verbs, their output, and their exit codes are unchanged.
- Adds the `skills-inventory` skill, a thin wrapper that resolves the checkout from the installed symlink and runs the same listing verb with every flag passed through; it reports and never repairs.
- Adds the `skill-inventory` intent; the registry now carries 36 intents over 32 skills.
- README and `docs/install.md` document the listing verb; `docs/agent-discovery.md` counts are re-derived for the 32-skill tree. Nothing else changed.

## 0.2.0

Documentation release recording measured behaviour of the set; no skill, registry, installer, or tooling changed.

- Adds `docs/evidence.md`, a page for users of the set recording what two measured comparison runs established for it against the vendored superpowers and gstack collections on the same model, tasks, and blind judges.
- With a test-driven-development instruction in the prompt all three collections scored the ceiling, and with it removed all three collapsed to 40 of 100; the page records the plain consequence that the prompt, not the skill set, carries the process.
- Documentation shape was the one measured difference traced to a skill: `document-generate` supplied the tutorial, how-to, reference, and explanation shape when no prompt prescribed it, with documentation at 73.4 of 100 against 58.2 and 59.6 for the other collections.
- The gstack collection's 63 skills were never read in any session across the two runs, a finding replicated in both runs; this set's skills were read in two of nine sessions in the first run and four of nine in the second, and both counts are recorded on the page.
- Removes the committed proof result matrices under `proof/results/` from tracking: the harness writes local result artifacts that are never tracked, `proof/README.md` presents the output directory as a suggestion, and the recorded result and its provenance stay described there.
- Corrects the Treehouse copyright holder in `THIRD_PARTY_NOTICES.md`.
- No functional change to any skill, no behaviour change, and no claim of quality improvement; the release number carries the added documentation, the untracking, and the attribution correction only.

## 0.1.0

First release of the em-skills skill set.

- One owner per intent through `registry.yaml`: 35 intents, each owned exactly once by a shipped skill or an external mechanism CLI, with 31 skills under `skills/`.
- Five capability areas: the engineering core, planning and execution, experience review, evidence audits, and documentation and evaluation.
- Mechanism work is composed, never vendored: `chrome-devtools-axi`, `gh-axi`, `lavish-axi`, `quota-axi`, and `tasks-axi` are installed by the dotfiles repository, `treehouse` owns worktree lifecycle, and `no-mistakes` owns the delivery gate; every one is called directly.
- Supported agents with their user-scope install roots: pi at `~/.pi/agent/skills`, OpenCode at `~/.config/opencode/skills`, Codex at `~/.codex/skills`, and Claude Code at `~/.claude/skills`.
- Install, check, and uninstall through `./install/skills`, `./install/skills --check`, and `./install/skills --uninstall`, with standalone read-only mechanism verification through `./scripts/verify-mechanisms`.
- Containerised activation proof committed under `proof/results/latest/` and run on pi only: 31 skills, 93 probes, 30 skills with all three probes correct, 15/15 mechanism checks resolved, and no probe errors. The committed matrix does not cover OpenCode, Codex, or Claude Code.
