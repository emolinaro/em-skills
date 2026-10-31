# em-skills

`em-skills` is a small personal skill set for the Pi harness.
It keeps one discoverable owner for each common intent and composes with independently installed tools instead of copying their state machines.

This draft implements the Phase 0 safeguards and Phase 1 engineering core recommended by the skills landscape review.
It is not a wholesale fork of Superpowers, gstack, David Ondrej's skills, or Matt Pocock's skills.

## Design rules

- One intent has one owner in `registry.yaml`.
- Skill names describe capabilities, never vendors or personas.
- Pi-native descriptions begin with a concrete trigger and include the nearest exclusion.
- Each `SKILL.md` stays at or below 200 lines and 1,500 words.
- Optional references sit one hop from the skill body under `references/`.
- Deterministic checks belong in scripts, while skill prose carries judgment and decision points.
- Provenance stays in `sources.yaml` rather than consuming installed skill context.
- Review skills report by default and never mutate by implication.
- Push, pull-request creation, merge, deploy, destructive actions, and check waivers require an explicit human decision.

Treehouse is the sole worktree-lifecycle owner.
The `worktree-use` skill teaches the authority boundary and calls the installed command directly without wrapping, vendoring, pinning, or patching it.

no-mistakes is the sole delivery-gate owner.
The `delivery-gate` skill teaches the invocation boundary and calls the installed command directly without copying its review, test, push, pull-request, or CI state machine.

## Install for Pi

The installer manages only links for skills in this repository under `~/.pi/agent/skills`.
It refuses to overwrite an unrelated file, directory, or symlink.

```sh
./install/pi
./install/pi --check
```

To remove only links owned by this repository:

```sh
./install/pi --uninstall
```

Run the repository checks before installation or after any change:

```sh
./scripts/lint-skills
./scripts/test-discovery
bash tests/tooling.test.sh
```

`scripts/test-discovery` prints the positive, near-miss, and explicit-invocation checklist to run in fresh Pi sessions.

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
2. Run `./install/pi --uninstall` before removing its source directory.
3. Remove its registry and provenance entries without assigning the intent to two owners during transition.
4. Remove the skill directory and reinstall the remaining set.
5. Run lint, tooling tests, and discovery tests, then record the replacement evidence in the commit.

## Adoption boundary

This set replaces the vendored Superpowers and gstack collections only after each replacement has proven itself on real work.
Both collections stay installed until that evidence exists, and their always-on routers are retired only after the later planning and execution replacements pass discovery and behavior tests.

## Roadmap

The following owners are intentionally absent from this first draft:

- Planning, specification, and discovery: `design-intake` for initial clarification, `product-intake` for product strategy, `write-spec` for executable specifications, `write-plan` for implementation plans, and `wayfinder` for multi-session decision maps.
- Design: `design-review` for live visual quality and `design-plan-review` for proposed interfaces.
- Developer experience: `dx-review` for onboarding, time-to-first-success, errors, and plan-versus-reality checks.
- Security: `security-audit` for read-only application threat and evidence review.
- Documentation: `documentation-audit` for diff-to-doc coverage and `document-generate` for Diataxis-shaped authoring.
- Test and architecture audit: `test-audit`, `shared-code-audit`, and `eval-plan` for evidence-backed test value, extraction value, and paid evaluation design.
- Memory and retrospective: `context-handoff`, `capture-learning`, and `retro` for durable handoff, evidence-backed learnings, and trend review.
- Parallel execution: `parallel-work` and `execute-task-graph` for authorized independent work and dependency-frontier execution.
- Browser control: `browser-control` for deterministic navigation, screenshots, console evidence, and network evidence through the available adapter.
- Specialist packs: opt-in iOS QA and repair, PDF inspection and creation, diagram generation, and motion design.

Merge, release, deploy, and canary workflows also remain separate, explicitly authorized operations rather than hidden extensions of `ship`.
