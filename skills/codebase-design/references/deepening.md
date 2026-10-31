# Deepening a module

Use this reference when behavior is scattered across shallow wrappers, pass-through helpers, or callers that each reconstruct the same policy.

## Map the cluster

List the current callers, interfaces, implementations, side effects, invariants, and dependency directions.
Separate policy decisions from transport, storage, and framework mechanics.

## Choose ownership

Name the behavior one module should own.
Move the decisions behind one small interface rather than layering another wrapper over the same public complexity.

## Categorize dependencies

- Stable policy belongs inside the module.
- Variable external systems belong behind justified seams.
- Pure data may cross the interface when callers already own it.
- Incidental framework objects should not leak through the interface without a caller need.

## Replace, do not layer

Prefer replacing the shallow public path with the deeper interface.
A compatibility adapter may exist temporarily when callers cannot migrate atomically, but it should have a removal condition.

Test the new module through its public interface.
Do not keep the old implementation alive only to make private tests pass.

## Completion check

The change is deeper when callers know fewer facts, duplicated policy disappears, real variation still has adapters, and the deletion test shows the module concentrates rather than erases complexity.
