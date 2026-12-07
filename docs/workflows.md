# Workflows

Flow diagrams for the skill set's operating loops; the README carries the operational step lists.

## Adding a skill

The one-owner rule is a decision at the start, not a cleanup at the end: an intent that is already owned is extended rather than duplicated.

```mermaid
flowchart TD
  A["new intent"] --> B{"already owned?"}
  B -- yes --> C["extend the existing owner"]
  B -- no --> D["write skills/NAME/SKILL.md"]
  D --> E["register in registry.yaml + sources.yaml"]
  E --> F["./dist/lint-skills.js"]
  F --> G["./dist/test-discovery.js"]
  G --> H["commit on a branch"]
```

## In a session

One intent resolves to exactly one skill, and mechanism work is handed to its owner rather than copied into the skill body.

```mermaid
sequenceDiagram
  participant H as Human
  participant A as Agent
  participant S as Skill set
  participant M as Mechanism owner
  H->>A: states the work
  A->>S: matches an intent from descriptions
  S-->>A: exactly one SKILL.md
  A->>M: hands off delivery, browser or forge work
  M-->>A: result
  A-->>H: outcome
```

## Changing the skill set

The set is a project like any other: local gates first, then the delivery gate, then the one step that is never automated.

```mermaid
flowchart LR
  B["feature branch"] --> T["lint + discovery + tests"]
  T --> N["no-mistakes gate"]
  N -- red --> B
  N -- green --> P["pull request"]
  P --> W{"human merge word"}
  W -- yes --> M["merged"]
  W -- no --> B
```
