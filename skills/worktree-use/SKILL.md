---
name: worktree-use
description: Use when an isolated checkout is needed or an assigned Treehouse slot must be understood, especially in a supervised fleet; do not use to reimplement or administer worktree lifecycle.
---

# Worktree use

Treehouse is the sole worktree-lifecycle owner in this environment.
Use the installed `treehouse` command directly.
Never wrap, vendor, fork, patch, or pin its implementation in this skill set.

## Supervised work

Use the slot you were given.
Verify `pwd -P` and `git rev-parse --show-toplevel` resolve inside that assigned worktree before branching or editing.

As a supervised worker:

- Do not run `treehouse get` for another slot.
- Do not return your assigned slot when work finishes.
- Do not return any other slot.
- Do not prune, destroy, move, reassign, or otherwise administer the shared pool.
- Do not use raw `git worktree` lifecycle commands as a substitute.

Ask the supervisor for a slot or a lifecycle action when the current assignment is missing, wrong, damaged, or insufficient.
The supervisor owns allocation and return.

## Standalone command semantics

Outside a supervised fleet, check the installed help before acting:

```sh
treehouse get --help
treehouse return --help
```

`treehouse get` acquires a pooled worktree and opens a shell in it.
It normally hands over a detached HEAD unless a branch flag is requested.

`treehouse get --lease` is the non-interactive durable form.
It reserves the slot in persistent state and prints its absolute path to standard output by default.
That slot remains unavailable to later acquisition and pruning until the same lease is released with `treehouse return <path>`.

`treehouse return [path|name]` releases the named slot after terminating lingering processes and checking that no foreign process remains.
It may prompt before discarding uncommitted changes.
If return would discard uncommitted changes, stop and require an explicit human decision.
Return only a slot you personally acquired and positively identified.
Never use broad or forced return modes without an explicit human decision and confirmed target.

## Working in a slot

Create the task branch only in the assigned or acquired slot.
Keep unrelated user changes intact.
Before handoff, report the path, branch, head, status, and any running process that still depends on the slot.

Do not infer that an apparently idle directory is free.
Treehouse state and the supervising authority decide ownership.

## Finished

This skill is finished when work occurs only in the authorized slot, lifecycle commands follow the installed help and authority boundary, and the owning supervisor or user receives the exact handoff state.
