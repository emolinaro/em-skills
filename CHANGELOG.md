# Changelog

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
