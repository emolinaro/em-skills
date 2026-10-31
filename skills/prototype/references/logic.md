# Logic prototype

Build a small state-machine playground when the question concerns rules, transitions, ordering, or edge cases.

## Artifact

Prefer a single self-contained HTML file when no project runtime is needed.
Otherwise use the project's existing local runner and the smallest possible route or command.

Include:

- The exact design question.
- Current state rendered as readable data.
- Buttons or commands for every meaningful event.
- Guided scenarios for happy paths, invalid transitions, retries, cancellation, and recovery.
- An append-only event log with before and after state.
- A reset action.

Do not hide impossible transitions.
Disable them only if the UI also explains why, or allow them and render the rejection result.

## Evaluation

Ask whether the states are understandable, transitions are complete, illegal moves fail clearly, and recovery paths preserve invariants.
Capture any state or event that the model cannot express cleanly.

The prototype is complete when the stakeholder can drive the disputed cases without reading source code and the evidence resolves the original question.
