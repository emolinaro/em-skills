---
name: skill-authoring
description: Use when creating, editing, splitting, reviewing, or retiring an agent skill, especially when discovery is noisy, a body has drifted, or two skills compete for one intent; do not use for ordinary project documentation.
---

# Skill authoring

A skill owns one reusable intent and changes behavior that a fresh agent would otherwise get wrong.
Mechanical constraints belong in deterministic scripts.

## Start with the registry

Name the user intent and search `registry.yaml` for its current owner.
If an owner exists, improve or retire that owner rather than adding a peer.
Use capability names, not vendor, persona, or suite names.

Write before-and-after discovery cases:

- Positive prompts that should load the skill.
- Near-miss prompts that should not load it.
- Explicit invocation by skill name.
- Pressure scenarios for behavior the agent is tempted to violate.

For behavior-shaping skills, run a fresh-session baseline without the skill and record the actual failure or rationalization.
Do not author rules for a failure the baseline does not exhibit.

## Portable shape

Use:

```text
skills/<name>/
  SKILL.md
  references/     # optional, directly linked from SKILL.md
  scripts/        # optional deterministic helpers
```

Frontmatter permits only `name` and `description`; both are required.
The name must equal the directory.
The description begins with `Use when`, states concrete triggers, and names the nearest exclusion.
Keep workflow details out of the description so discovery causes the body to load.

The body tells a fresh agent:

1. When the skill applies.
2. What to do in decision order.
3. Where human authorization is required.
4. What evidence proves the workflow is finished.

## Edit ladder

Use the smallest change that solves the observed failure:

1. Tighten the description for false activation or missed discovery.
2. Clarify one decision or required output slot.
3. Remove obsolete, duplicated, or model-obvious prose.
4. Move optional detail into a one-hop reference.
5. Move deterministic work into a colocated script.
6. Split only when the body truly owns two independent intents.
7. Retire the skill when the behavior is enforced elsewhere or no longer useful.

## Size and drift

Keep `SKILL.md` at or below 200 lines and 1,500 words.
Check every instruction against current tools, project authority, and upstream behavior.
Do not copy generated suite bodies or vendor runtime state machines.
When a skill needs a mechanism, name its axi owner: `gh-axi` for forge work, `chrome-devtools-axi` for browsers, `lavish-axi` for visual review surfaces, `quota-axi` for quota reads, and `tasks-axi` for backlog state.
Reference the installed owner skills, including `lavish` for `lavish-axi`; never duplicate their shims or describe a home-grown alternative.
The dotfiles installation is the single installation path. This set only verifies prerequisites; it never installs, upgrades, pins, or vendors those tools.

For imported ideas, read the upstream license first.
Record repository, exact revision, path, license, imported ideas, local changes, and review date in `sources.yaml`.
Keep required attribution with distributed copies.

## Pressure-test cycle

1. Red: run the baseline and record the failure.
2. Green: write the minimum guidance that addresses that failure.
3. Re-run positive, near-miss, explicit, and pressure cases in fresh sessions for every supported agent.
4. Refactor: close demonstrated loopholes and remove words that change nothing.
5. Repeat until the behavior is stable across fresh sessions.

Test with the weakest model expected to use the skill.
Each skill must work when discovered from its description and loaded directly.

## Repository gates

Run:

```sh
./dist/lint-skills.js
./dist/test-discovery.js --checklist
npm test
```

Inspect the generated checklist and run it in fresh sessions for every supported agent before considering activation proven.
The gates parse well-formed `registry.yaml`, `sources.yaml`, and frontmatter exactly as the tooling they replaced; parity for exotic malformed YAML shapes (BOM nesting, typed and collection keys, bigint-versus-float equality, year-0 leap days) is out of scope and must not be claimed.
Installation, push, pull-request creation, or retirement of an existing active owner requires the relevant human decision.

## Finished

This skill is finished when one intent has one owner, positive and near-miss discovery behave correctly, pressure cases improve over baseline, lint and tooling tests pass, provenance is exact, and the skill proves useful on real work.
