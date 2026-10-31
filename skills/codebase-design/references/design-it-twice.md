# Design it twice

Use this reference when a consequential seam or public interface has at least two plausible shapes.

## Produce alternatives

Sketch two or three genuinely different interfaces.
Do not make cosmetic variations of the same method list.

For each alternative, show:

- A representative caller.
- Error and cancellation behavior.
- Configuration and ordering constraints.
- The adapters required by real variation.
- How a behavior test crosses the interface.

## Compare

Score each alternative on:

- Caller knowledge.
- Leverage per interface concept.
- Locality of implementation and tests.
- Ease of expressing invariants.
- Compatibility with actual adapters.
- Cost of future interface change.

Choose the smallest interface that keeps important behavior explicit.
Record the rejected alternatives in the task report or approved design artifact, not a new ADR unless the human explicitly requests one.
