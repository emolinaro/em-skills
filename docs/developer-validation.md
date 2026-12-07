# Developer validation

Depth for the repository's developer tools and local gates; the README carries the commands and the essentials.

The developer tools `tools/lint-skills.ts`, `tools/test-discovery.ts`, and the `node:test` suite require Node.js 20 or newer.
Bundled copies are committed under `dist/`, so running them does not require an npm install; rebuilding requires `npm ci` and `npm run build`.
This is a development-only requirement, separate from installing and using the skills.
Native discovery checks additionally use any installed agent binaries.

The YAML parsers in these tools reproduce the diagnostics, output shape, and exit codes of the tooling they replaced for well-formed `registry.yaml`, `sources.yaml`, and frontmatter input.
Parity for exotic malformed YAML - BOM-prefixed documents with nested first lines, typed and collection mapping keys, bigint-versus-float equality, year-0 leap days, and similar edge shapes - is out of scope and must not be claimed.

## test-discovery behaviour and options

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

## Tooling test suite

The tooling suite isolates HOME and XDG directories for every installer command, strips inherited environment overrides, verifies unrelated skills/config files and idempotency, and tests collision and lint failures.
It requires the real dotfiles tools and shims, links the existing shim files into temporary HOME fixtures, and verifies both standalone and installer checks with the real CLIs.
Missing tools are simulated with PATHs that omit all mechanisms or a single selected executable; missing shims and failed help commands are also tested. No test makes package-manager calls or downloads, and no test writes into real user config directories.
On macOS, an OS sandbox also prevents test subprocesses from writing outside their temporary tree or using the network.
