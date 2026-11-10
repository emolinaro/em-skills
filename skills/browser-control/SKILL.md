---
name: browser-control
description: Use when a task needs live page navigation, interaction, screenshots, console or network evidence, or page script evaluation; do not use for source-only review or to choose a QA strategy.
---

# Browser control

`chrome-devtools-axi` owns browser operations.
Read its installed `chrome-devtools-axi` owner skill and the installed command help.
This guide adds task boundaries and evidence handling; it does not replace the shipped shim.

Use the installed CLI directly. The dotfiles installation owns the executable and shim.
If either is missing or broken, report the prerequisite failure.
Never install, upgrade, pin, vendor, or repair it here, and never substitute a second browser adapter, driver, or bundled browser.

## Establish scope

Identify the target page, session, permitted actions, and evidence destination from the task.
Preserve the user's existing session and unrelated tabs.
The session belongs to the human: use their existing authenticated session rather than typing passwords, one-time codes, or other credentials into a page.
Never print, retain, or cite cookies, tokens, authorization headers, or localStorage values; redact every secret from console or network evidence before it enters the retained evidence directory or the report.
Follow the installed owner's connection guidance; do not invent a separate connection layer.

Default to read-only inspection: navigation to the requested page, snapshots, screenshots, console and network reads, and observational script evaluation.
Navigation can itself trigger effects, so do not follow action URLs under read-only authorization.
Clicking, filling, submitting, uploading, or scripts that mutate page or application state require authorization explicitly supplied by the task.
An authorized interaction test covers its specified actions and test data; it does not authorize unrelated purchases, publication, deletion, or account changes.
If an action exceeds that scope, stop at the boundary and report the decision needed.

## Installed command surface

Start with `chrome-devtools-axi --help` and `<command> --help` for the command in use.
Installed help is authoritative if its interface changes.
The documented navigation command is `open`, not `navigate`.

| Need | Command |
| --- | --- |
| Navigate and obtain a snapshot | `chrome-devtools-axi open <url> [--full]` |
| Inspect current accessibility tree | `chrome-devtools-axi snapshot [--full]` |
| Click an authorized target | `chrome-devtools-axi click @<uid> [--full]` |
| Fill an authorized field | `chrome-devtools-axi fill @<uid> <text> [--full]` |
| Save visual evidence | `chrome-devtools-axi screenshot <path> [--uid @<uid>] [--full-page] [--format png\|jpeg\|webp]` |
| Read console messages | `chrome-devtools-axi console [--type <type>] [--limit <n>] [--page <n>]` |
| Read one console message | `chrome-devtools-axi console-get <id>` |
| Read network requests | `chrome-devtools-axi network [--type <type>] [--limit <n>] [--page <n>]` |
| Read request details | `chrome-devtools-axi network-get [id]` |
| Evaluate page script | `chrome-devtools-axi eval <js>` |

Use element refs exactly as printed by the latest snapshot, including the generation tag, such as `@g3:12`.
After `STALE_REF`, take a new snapshot and identify the intended element again; do not guess a replacement ref or blindly retry an action.
Quote text and script arguments for the shell.
For observational evaluation, `chrome-devtools-axi eval 'document.title'` reads a value.
Multi-statement evaluation accepts a function; inspect its effects before running it.

## Retain evidence

Choose a persistent task evidence directory before capture, outside the worktree when the task is report-only.
Record URL, time, viewport, session context, reproduction steps, commands, exit status, and the path to each artifact.
Save evidence before navigation or session changes can discard it, capturing console and network output to a scratch path outside the evidence directory:

```sh
chrome-devtools-axi snapshot --full > "$evidence_dir/before.snapshot.txt"
chrome-devtools-axi screenshot "$evidence_dir/before.png"
chrome-devtools-axi console > "$scratch_dir/before.console.txt"
chrome-devtools-axi network > "$scratch_dir/before.network.txt"
```

Set `evidence_dir` to the task's chosen directory and `scratch_dir` to a temporary path outside it first.
Redact cookies, tokens, and authorization headers in the scratch console and network files, then move only the redacted copies into `evidence_dir` as `before.console.txt` and `before.network.txt` and link only those.
Check command success and inspect the saved files before citing them.
Console and network lists may be paginated; capture relevant additional pages and detail records to the scratch path and redact them the same way when the finding depends on them.
Keep before and after captures under distinct names and do not overwrite or delete cited evidence.
Use the screenshot's reported absolute path and link retained files in the report so later readers can inspect the proof.

## Finished

Report the page and actions exercised, observations, retained evidence paths, and any authorization or connection limits.
Claim only what the captured evidence proves.
