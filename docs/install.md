# Installer details

Depth for `./install/skills`; the README carries the commands and the essentials.

Command examples (no arguments selects all four agents; `--agent` accepts repeated selections, comma-separated names, and `all`):

```sh
./install/skills --agent pi
./install/skills --agent opencode --agent codex
./install/skills --agent pi,codex,claude-code
./install/skills --agent all --check
./install/skills --agent claude-code --uninstall
./install/skills list
./install/skills --list --agent pi
./install/skills list --per-agent
./install/skills list --json
./install/skills list --strict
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

## Listing the inventory

`list` (alias `--list`) prints a read-only catalogue: it never writes, installs, uninstalls, repairs, or makes network calls. It defaults to all four agents. Use `--agent` to narrow either human view or the JSON document.

The catalogue has one row per skill. The `AGENTS` column lists every selected agent served by a root containing or expected to contain that skill, in the order pi, opencode, codex, claude-code. Descriptions wrap at word boundaries under `DESCRIPTION` on a 120-column page. A word wider than the column prints in full. For a skill with different descriptions across roots, the catalogue prefers a non-stale row's description over a stale one.

Skills installed for every serving agent appear first, with just the name, agents, and description. Other skills appear under `shipped`, `missing`, or `stale`, sorted by name within each group. When agents differ, each non-installed agent carries its own status in parentheses. A skill with several such statuses appears under `stale` if present, then `missing`, then `shipped`. The summary counts the underlying audit rows.

`list --per-agent` prints the audit table. Each row gives the skill name, a description from the served SKILL.md frontmatter (from this release when the entry is absent), the agent, target path, and status. This table caps descriptions at 66 characters or bytes, depending on locale, and marks clipping with `...`. Use `--json` for the full description of each individual entry.

Each agent is reported against one root: the shared root `~/.agents/skills` serves pi, OpenCode, and Codex whenever it exists, is readable, and holds a link into this release, and their native roots then produce no rows; an agent with no serving shared root - Claude Code always, and the others when the shared root does not serve them - is reported against its native root when that root exists on disk; and otherwise it has no rows at all, because a root that is absent on disk is never invented as a wall of shipped rows. An installation that populates the shared root is therefore reported as installed there. This installer's install and uninstall verbs write the per-agent native roots and never the shared root, so a missing or stale row reported against the shared root is resolved by whatever populates that root, not by reinstalling from this checkout. A native root that exists while the shared root serves its agent is still scanned: the entries it does not own appear in the external section, while links into this release are omitted because they duplicate an install the agent is served from.
In the audit table and JSON, release skills are sorted by name and agents follow the installer's fixed order (pi, opencode, codex, claude-code); extra links found in a served root that are not external entries are reported after them as their own stale rows.
A broken link or an unreadable SKILL.md leaves the description as a stated gap rather than invented text.

The four statuses:

- `installed`: a link is present and resolves to this release's SKILL.md.
- `shipped`: the skill is in this release but not installed in that root, and that root holds no entry at all for another release skill.
- `missing`: that root holds at least one entry for another release skill, this skill is expected there, and no link is present - drift such as a removed link or a skill added since the last install.
- `stale`: an entry sits in a served root that is not a current install of this release: a link this release does not contain, a link resolving outside the release tree, or a foreign path occupying a skill's target. An unowned entry in the served shared root outside a release skill's target, and the unowned entries in a root that serves no agent, are external entries instead.

A second section lists the external tools and other real entries that share the scanned roots, each with its path, resolved path, and a provable source label (`directory`, `file`, `symlink`, `broken symlink`, or `other`); this installer does not own them and never claims to.
The mechanism-owner shims installed under `~/.agents/skills` are the canonical entries, and that shared root is scanned whenever pi, opencode, or codex is selected because those agents read it; its unowned entries outside a release skill's target appear in this section even when they are links, while links into this release never do, because this installer owns them - they are skills-table rows when their root serves and are otherwise omitted.
Entries under a selected native root that this installer does not own also appear there. In a native root that serves its agent, links belong to the skills table as installed or stale rows while non-link entries appear here unless they sit at a release skill's target; in a native root that exists while the shared root serves its agent, every unowned entry appears here and links into this release are omitted as duplicates of the served install. No entry is ever listed twice.

Exit codes: the listing exits zero whenever it was produced, even with missing or stale rows, which are reported facts rather than failures; it exits non-zero only when the listing cannot be produced - an unreadable root, an unparseable agent selection, or an invalid or unknown flag (exit 2 with usage).
`--strict` exits non-zero after printing everything when any row is missing or stale.
`--json` prints one document with the `source_root`, the selected `agents`, `skills` entries (`name`, `description` - null for a stated gap - `agents`, `target`, `status`), `external_tools` entries (`name`, `path`, `resolved`, `source`), and a `summary` count per status.
The `skills-inventory` skill wraps this verb for use inside an agent session.
