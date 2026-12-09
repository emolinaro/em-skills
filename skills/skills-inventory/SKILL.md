---
name: skills-inventory
description: Use when asked which skills are available, what is installed where, or what is stale or missing in the served skill roots; runs the installer's read-only listing verb and never repairs, installs, or uninstalls anything; do not use for install, check, repair, or uninstall requests.
---

# Skills inventory

Answer questions about the skill set itself - which skills exist, where each is installed, and what is stale or missing - by running the installer's own listing verb, never a second implementation.

## Run the inventory

Run the helper script one hop from this skill body:

```sh
scripts/inventory.sh
```

The script resolves this checkout from its own location - the installed skill is a symlink, so it resolves the real path first - and then runs the installer's listing verb with every flag passed through.
The default catalogue shows each skill once with its serving agents and full, word-wrapped description. Use `--per-agent` for the audit table, `--json` for the per-agent document, and `--agent` to narrow any view. `--strict` exits non-zero after printing when any row is missing or stale.

## Read the table

Skills installed for all their serving agents appear first. Other skills are grouped by status. When a skill differs across agents, the catalogue labels each non-installed agent with its own status. The summary counts audit rows.

The audit table shows one row per skill per served agent root, with the name, a description from SKILL.md frontmatter, the agent, the target path, and the status.
Each agent is reported against one root: the shared root when it holds links into this release and the agent reads it; otherwise its native root when that root exists on disk; and otherwise no rows at all, because a root that is absent on disk is never invented. A native root that exists while the shared root serves its agent produces no skill rows, its unowned entries are external entries, and links into this release are omitted as duplicates of the served install.

- `installed`: a link is present and resolves to this release's SKILL.md.
- `shipped`: the skill is in this release but not installed in that root, and that root holds no entry at all for another release skill.
- `missing`: that root holds at least one entry for another release skill, this skill is expected there, and no link is present - drift such as a removed link or a skill added since the last install.
- `stale`: an entry sits in a served root that is not a current install of this release - a link this release does not contain, a link resolving outside the release tree, or a foreign path occupying a skill's target. An unowned entry in the shared root outside a release skill's target, and the unowned entries in a root that does not serve its agent, are external entries instead.

A second section lists the external tools and other real entries that share the scanned roots, each with its resolved path and a provable source such as a directory or a symlink.
This installer does not own them, does not manage them, and does not claim to; links into this release never appear there, because they are skills-table rows when their root serves and are otherwise omitted.

## Render a Lavish board

When the ask includes a visual or reviewable format - the word lavish, a request for a board, a page, or something to annotate - produce the inventory as a Lavish table instead of the terminal table, through `lavish-axi`, the mechanism owner for visual review surfaces. This adds no new dependency, flag, or template file: `lavish-axi` is already an installed mechanism this set composes with, not something this skill installs or wraps.
Read its installed `lavish` owner skill, and have that surface write its artifact outside the reviewed worktree, in the task's scratch or evidence location.
Preflight it read-only before use - a plain `lavish-axi --help` creates its state directory and sends telemetry on every run, so pin the state root at the filesystem root and disable telemetry:

```sh
command -v lavish-axi && LAVISH_AXI_STATE_DIR=/ LAVISH_AXI_TELEMETRY=0 lavish-axi --help >/dev/null 2>&1
```

When this preflight fails, stop, name the missing mechanism, and report it - never substitute another surface and never proceed as if the review surface existed.
The data comes from the same listing verb's default catalogue, `scripts/inventory.sh` with no flags (or `install/skills list` without `--per-agent` or `--json`), which already prints one row per skill with the serving agents, the full description and the status, then the external section: the terminal catalogue and the Lavish table are two renderings of that same output, so the Lavish table reads the grouping, agent list, status and description the catalogue already derived, and no status meaning changes.
`--json` is the per-agent audit document, not this render's source: its rows carry one agent, one status, and a stale target's description, so collapsing them would be a second implementation.

Produce this shape:

- a short header with the counts, labelled so they cannot be read as skill counts: `skills: 32 · agents: 4 · installed rows: 128 · stale rows: 0 · external: 0`. The installed and stale figures are the terminal summary's own row counts from that same listing - skill-per-root rows across the served roots, not distinct skills, so an all-installed four-agent set is 32 skills but 128 installed rows - while the skill figure counts skill rows, the agent figure counts serving agents, and external counts external entries;
- one row per skill with the skill name, its own full description, the agents that serve it, and its status;
- a second table for the external entries, one row per entry with its resolved path and its source.

## Reports are facts

The inventory is read-only: it never writes, installs, uninstalls, repairs, or makes network calls.
`missing` and `stale` rows are reported facts, not failures; the listing exits zero whenever it was produced, and only `--strict` turns missing or stale rows into a non-zero exit after everything is printed.

## Act on a row

For a `missing` row, name the repair to the human rather than performing it: one reported against an agent's native root is repaired by reinstalling from this checkout, while one reported against the shared root needs whatever populates that root, such as a dotfiles or system build, because this installer never writes it.
A `stale` row is not repaired by reinstalling: the installer refuses to replace an existing or foreign entry, and its uninstall removes only links that resolve inside this checkout, so a foreign, dangling or extra link survives a reinstall. Investigate it before anything changes, because it may be a retired skill's leftover, a link left by another checkout, or a foreign path someone placed in the root, and an occupied target needs a human decision first.
This skill never runs an install, check, repair, or uninstall verb, never writes to a served root, and never performs the repair itself.
