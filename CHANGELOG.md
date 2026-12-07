# Changelog

## 0.1.0

First release of the em-skills skill set.

- One owner per intent through `registry.yaml`: 35 intents, each owned exactly once by a shipped skill or an external mechanism CLI, with 31 skills under `skills/`.
- Five capability areas: the engineering core, planning and execution, experience review, evidence audits, and documentation and evaluation.
- Mechanism work is composed, never vendored: `chrome-devtools-axi`, `gh-axi`, `lavish-axi`, `quota-axi`, and `tasks-axi` are installed by the dotfiles repository, `treehouse` owns worktree lifecycle, and `no-mistakes` owns the delivery gate; every one is called directly.
- Supported agents with their user-scope install roots: pi at `~/.pi/agent/skills`, OpenCode at `~/.config/opencode/skills`, Codex at `~/.codex/skills`, and Claude Code at `~/.claude/skills`.
- Install, check, and uninstall through `./install/skills`, `./install/skills --check`, and `./install/skills --uninstall`, with standalone read-only mechanism verification through `./scripts/verify-mechanisms`.
- Containerised activation proof committed under `proof/results/latest/` and run on pi only: 31 skills, 93 probes, 30 skills with all three probes correct, 15/15 mechanism checks resolved, and no probe errors. The committed matrix does not cover OpenCode, Codex, or Claude Code.
