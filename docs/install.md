# Installer details

Depth for `./install/skills`; the README carries the commands and the essentials.

Selection examples (no arguments selects all four agents; `--agent` accepts repeated selections, comma-separated names, and `all`):

```sh
./install/skills --agent pi
./install/skills --agent opencode --agent codex
./install/skills --agent pi,codex,claude-code
./install/skills --agent all --check
./install/skills --agent claude-code --uninstall
./install/skills --help
```

Default installation uses the user roots in the [supported-agents matrix](../README.md#supported-agents), honoring the named environment overrides.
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
