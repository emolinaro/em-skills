# Portability profile and lint rules

Depth for the repository's portable frontmatter profile and skill lint; the README carries the essentials.

## Frontmatter profile

The repository's portable frontmatter profile allows **only `name` and `description`**, both required strings from the [Agent Skills specification](https://agentskills.io/specification).
This is the discovery core used by all four agents, not the union of everything a particular parser tolerates.
Names match their directory, use lowercase letters/digits with single hyphens, and are at most 64 characters.
Descriptions begin with `Use when` and are at most 1,024 characters.
Optional specification fields (`license`, `compatibility`, `metadata`) remain outside this deliberately minimal profile; provenance lives in `sources.yaml` and notices in `THIRD_PARTY_NOTICES.md`.
The experimental `allowed-tools` field and agent extensions such as `user-invocable`, `argument-hint`, `tools`, `model`, and invocation/hook controls are forbidden.
Agents may ignore fields they do not implement; this repository never depends on those fields for behavior.

## Lint rules

Lint scans installed content under `skills/`, including descriptions, references, and helpers, for harness names, agent config paths, native tool identifiers, and router/bootstrap dependencies.
Ordinary English verbs such as read and write (including sentence-initial Read and Write) remain valid; agent-native tool identifiers do not.
Operational browser, forge, visual review surface, backlog, and quota-read instructions must name the corresponding axi owner in the body or reference containing them.
Lint reports `mechanism owner required: <tool>` for unnamed operations. The rules target operations and exempt recognized authorization prohibitions; a name in discovery frontmatter does not satisfy a body's ownership rule.
Enforcement pairs operational verbs with mechanism nouns: browser verbs such as open, navigate, go, click, fill, submit, capture, and take against browser-context nouns such as browser, web page, web flow, web site, web app, webpage, website, checkout, login, screenshot, and snapshot, and forge verbs such as read, list, merge, approve, label, assign, and reopen against forge, GitHub, GitLab, pull request, and issue.
Bare product nouns (page, form, link, tab, URL, field, button, sign-in) are deliberately not triggers because prose about server logs, configuration URLs, markdown links, page objects, migration or seed-file form data, and paper forms is not browser work; forge verbs that collide with local workflow prose (such as triage) require a forge noun to trigger.
A trigger needs an operational verb and a mechanism noun in one clause; four noun-anchored alternatives fire on the noun alone - "backlog state", "quota read(s)/reading(s)", a literal `gh` command reference (`gh pr`, `gh issue`, `gh api`, `gh run`, `gh repo`), and "browser for web" - because those phrases already name the mechanism. Clauses that forbid an action (do not, don't, must not, must never, should not, shall not, may not, cannot, never, stop before, pause before, does not authorize) are exempt. Lint checks the operational text before a prohibition and any comma tail marked with instead, but, rather, or alternatively, so "Never test against production, open the staging website instead." still requires chrome-devtools-axi. Plain comma lists of prohibited actions remain exempt. The exemption is lexical rather than semantic: a conditional cannot or may-not clause that forbids nothing is exempt the same way, and its comma tail is dropped when it lacks a recognized contrastive marker (see the accepted false negative below). URLs and dotted filenames do not split a clause.

The lint uses lexical matching with documented limits. An instruction whose verb and noun both fall outside these lists is not caught. Accepted false positive: "Check the server logs for browser errors." requires `chrome-devtools-axi` because "check" and "browser" match, even though the action concerns server logs. Accepted false negative: a conditional cannot or may-not clause can hide a following unnamed mechanism operation when its comma tail lacks a recognized contrastive marker, so "If the login form cannot be submitted, open the browser and reproduce the failure." and "The forge may not be reachable, so list the issues from the local mirror." pass without an owner, while the same clauses with an instead tail still require one. Known-limitation tests pin these boundaries. Further calibration cases are documented and tested as accepted boundaries without expanding or narrowing the matching rules.
