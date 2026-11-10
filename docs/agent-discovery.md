# Agent discovery evidence

Observed on **2026-11-06** on the task machine. The 23-skill counts cited below were re-derived from the current tree on **2026-11-10** by the same probes, because the skill set grows as the repository does; the loader and layout observations themselves are the 2026-11-06 ones. Discovery evidence must be re-verified after an agent upgrade; release numbers are deliberately not pinned here. These observations come from each installed agent, not paths inferred from another agent. No skills were installed into the real user's configuration. Existing directory checks were read-only and did not read credentials or settings contents.

The initial inventory was `command -v pi opencode codex claude`, followed by each binary's `--version` and `--help`, and `ls -l` of the returned executables. All four commands resolved under `/opt/homebrew/bin`. Resolve installation targets at read time rather than copying release-specific package directories into these instructions:

```bash
# Print each installed agent's absolute executable path after following symlinks.
for agent in pi opencode codex claude; do
  agent_path=$(command -v "$agent") || exit 1
  while :; do
    agent_dir=$(cd -P -- "$(dirname "$agent_path")" && pwd -P) || exit 1
    agent_path="$agent_dir/$(basename "$agent_path")"
    [ -L "$agent_path" ] || break
    agent_target=$(readlink "$agent_path") || exit 1
    case "$agent_target" in
      /*) agent_path=$agent_target ;;
      *) agent_path=$agent_dir/$agent_target ;;
    esac
  done
  printf '%s\n' "$agent_path"
done
```

The sections below identify the bundled files, commands, and loader observations that establish each discovery root.

`./dist/test-discovery.js` reproduces the user-root loader checks using a new temporary HOME, temporary XDG config/data/cache/state directories, an empty project, and a clean environment. Native commands run with `sandbox-exec`: network operations are denied, and writes are allowed only within that temporary tree and to `/dev/null`. A per-process 25-second timeout bounds the check. No credentials, real settings, plugins, or agent-home overrides are inherited. Its report distinguishes native loading from layout verification; a passing layout is not evidence of model activation. The Claude Code probe tolerates that binary's missing-credentials exit status and parses its debug log instead of command output.
Its YAML parsing reproduces the replaced tooling's diagnostics, output shape, and exit codes for well-formed `registry.yaml` input; parity for exotic malformed YAML - BOM-prefixed documents with nested first lines, typed and collection mapping keys, bigint-versus-float equality, year-0 leap days, and similar edge shapes - is out of scope and must not be claimed.

## pi

- Executable: `command -v pi` locates the Homebrew wrapper; resolve its symlink with the command above. `brew --prefix pi-coding-agent` returns the stable package prefix, whose wrapper delegates to `libexec/bin/pi`.
- **User root:** `~/.pi/agent/skills`, relocated by `PI_CODING_AGENT_DIR` to `$PI_CODING_AGENT_DIR/skills`. `pi --help` names the override and default. The installed `libexec/lib/node_modules/@earendil-works/pi-coding-agent/dist/config.js`, function `getAgentDir()`, returns the environment override or `join(homedir(), CONFIG_DIR_NAME, "agent")`, with `CONFIG_DIR_NAME` defaulting to `.pi`.
- **Project roots:** `.pi/skills`, plus `.agents/skills` in the working directory and ancestors up to the repository root (filesystem root outside a repository). The installed package's `docs/skills.md`, section **Locations**, explicitly lists these roots, the additional user root `~/.agents/skills`, and the project-trust requirement. Read it with `cat "$(brew --prefix pi-coding-agent)/libexec/lib/node_modules/@earendil-works/pi-coding-agent/docs/skills.md"`.
- **Layout and loader evidence:** that document specifies recursive discovery of directories containing `SKILL.md`. The installed `dist/core/skills.js` resolves directory symlinks and deduplicates identical real paths. `dist/test-discovery.js` imports its `loadSkills` export in Node with `{cwd: process.cwd(), skillPaths: [], includeDefaults: true}`. All 23 repository skill names and resolved source paths were returned from the temporary native user root. This tests the bundled loader, not a model session or the project-trust UI.
- **Frontmatter:** bundled docs list specification fields and the `disable-model-invocation` extension. Unknown fields are ignored. pi tolerates a name differing from the parent directory; our stricter name/directory rule remains portable.
- **Live configuration evidence:** `ls -ld "$HOME/.pi/agent/skills"` found no user skill root; `~/.pi/agent` exists on this machine without a skills subdirectory. No config mutation or settings-file inspection was needed.

## OpenCode

- Executable: `command -v opencode` locates the Homebrew executable link; resolve its installed target with the command above. `brew --prefix opencode` provides the stable package prefix without a release-specific directory.
- **User root:** `~/.config/opencode/skills`, or `$XDG_CONFIG_HOME/opencode/skills`. `opencode debug --help` exposes `paths` and `skill`. Under the isolated environment, `opencode --pure debug paths` reported `config` as the supplied `$XDG_CONFIG_HOME/opencode`, along with the supplied XDG data/cache/state paths and TMPDIR. `opencode --pure debug skill` returned a sentinel from that `skills` directory with its absolute `location`.
- **Project root:** `.opencode/skills`. The same offline listing returned a second sentinel placed at `<temporary-project>/.opencode/skills/<name>/SKILL.md`. A `.git` boundary was placed in that disposable project. This directly verified both scopes without credentials or a TUI.
- **Bundled documentation:** the `customize-opencode` built-in skill emitted by `opencode --pure debug skill` includes a **Where files live** table. It identifies user `~/.config/opencode/skill(s)/<name>/SKILL.md` and project `.opencode/skill(s)/<name>/SKILL.md`, and says config search walks from the working directory to the worktree root. The installer chooses the documented plural `skills` spelling.
- **Compatibility roots:** [OpenCode's own skill documentation](https://opencode.ai/docs/skills/) also lists user `~/.agents/skills` and `~/.claude/skills`, and project `.agents/skills` and `.claude/skills` in the ancestor search. The offline listing independently returned the Codex project sentinel in `.agents/skills`. `OPENCODE_CONFIG_DIR` can add a configuration search directory; it does not change our chosen XDG global install destination.
- **Layout and frontmatter:** the offline listing followed directory symlinks and returned all 23 installed repository skills. OpenCode documents `name`, `description`, `license`, `compatibility`, and `metadata`; it ignores unknown keys and does not use metadata for invocation controls.
- **Live configuration evidence:** `ls -ld "$HOME/.config/opencode/skills"` confirmed an existing populated user root. No existing config file was opened or changed.

## Codex

- Executable: `command -v codex` locates the Homebrew executable link; resolve its installed cask target with the command above.
- **User root:** `$CODEX_HOME/skills`, default `~/.codex/skills`. The binary embeds its own skill-installer instructions. `strings "$(command -v codex)" | rg -F 'Installs into'` identifies that destination and default. Its bundled creation instructions also name `$CODEX_HOME/skills`. This is separate from the supported shared root `~/.agents/skills`.
- **Project root:** `.agents/skills`. `codex debug --help` and `codex debug prompt-input --help` expose offline prompt rendering. With a temporary HOME, an explicit temporary `CODEX_HOME`, and a disposable project working directory, `codex debug prompt-input` included both `codex-user-proof` from `$CODEX_HOME/skills/codex-user-proof/SKILL.md` and `codex-project-proof` from `<project>/.agents/skills/codex-project-proof/SKILL.md`. The rendered `<skills_instructions>` mapped both to their respective filesystem roots. Neither path was inferred from pi or OpenCode.
- **Shared/ancestor scope:** the same offline probe also verified a distinct user `.agents/skills` sentinel and a project sentinel when invoked from a nested directory. The nearest project `.agents/skills` root is not a `.codex/skills` project install. The installer uses Codex home for user skills; it never populates shared or project roots.
- **Layout and frontmatter:** `dist/test-discovery.js` runs the same prompt-rendering command and checks the generated catalog for all 23 names and their `SKILL.md` paths. Directory symlinks are therefore verified. The shared behavior contract uses `name` and `description`; optional specification metadata is not treated as a cross-agent invocation/tool policy.
- **Live configuration evidence:** `ls -ld "$HOME/.codex/skills" "$HOME/.agents/skills"` confirmed both existing user roots. The loader probe used only temporary roots, never these real directories.

## Claude Code

- Executable: `command -v claude` locates the Homebrew executable link; resolve its installed cask target with the command above. The installer selection is `claude-code`.
- **User and project roots:** the installed binary's built-in instructions explicitly distinguish `.claude/skills/` in a project and `~/.claude/skills/` for use across projects. Reproduce with `strings "$(command -v claude)" | rg -F 'Create skills by adding'`. This is offline evidence for both scopes, independently of other agents.
- **User override:** the same binary's bundled JavaScript includes `process.env.CLAUDE_CONFIG_DIR ?? ...join(...homedir(), ".claude")`. A byte search for `CLAUDE_CONFIG_DIR` with surrounding text identifies that default resolver; `strings "$(command -v claude)" | rg -F 'CLAUDE_CONFIG_DIR??'` exposes the minified function. The installer uses `$CLAUDE_CONFIG_DIR/skills` when set.
- **Layout:** [Claude Code's own skills documentation](https://code.claude.com/docs/en/skills) specifies `<name>/SKILL.md` under both roots, including supporting files and symlinks. Online documentation can describe features beyond the installed binary; those features are not evidence of installed behavior. No alternate shared user root or later worktree fallback is assumed here.
- **Frontmatter:** Claude Code has extra invocation, tool, model, and hook controls. Those extensions are not our portable contract. Its current documentation describes informational specification fields as accepted without acting on their contents; the installed skill set uses only `name` and `description`.
- **Layout and loader evidence:** `claude --debug-file <scratch>/dbg.log -p hello` runs the installed binary non-interactively under the same offline sandbox profile. Without credentials it exits after printing `Not logged in`, after writing its skill-loading lines to the debug log: `Loading skills from: ... user=<fixture>/.claude/skills, project=[]` and `Loaded N unique skills (... user: N ...)`. `dist/test-discovery.js` parses those lines, checks the reported user root is the fixture root, and compares the loaded count against the installed set; with an empty fixture HOME the same lines report `user: 0`. An installed version that writes no parseable skill-loading lines yields an explicit loader-not-verified result, never a pass. Layout verification remains fallback evidence. A real fresh-session check is still needed to prove Claude Code activation, including any applicable trust or administrator policy; the offline report does not claim model activation from loader counts.
- **Live configuration evidence:** `ls -ld "$HOME/.claude/skills"` confirmed an existing populated root. No settings, authentication, or plugin state was read or modified.

## Portable profile and verification limits

The [Agent Skills specification](https://agentskills.io/specification) requires `name` and `description`; its other fields are optional. Our allowed key set is exactly those two required discovery fields, with the specification's name and length limits. This deliberately narrower profile excludes optional metadata as well as agent extensions. It does not claim that other specification fields are invalid in every agent; ignoring a field is not portable execution semantics. Provenance and licensing remain in repository metadata and notices.

Both native and compatible roots may contain the same names. Agent-specific precedence, project trust, disabled-skill settings, and context limits can affect actual sessions. Install/check never rewrites those policies. The offline report establishes link integrity and, where stated, loader/catalog visibility in an isolated default configuration. The `--checklist` prompts are the separate manual activation/behavior test for every supported agent.
