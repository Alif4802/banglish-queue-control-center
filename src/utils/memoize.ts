/**
 * Minimal reselect-style selector memoization.
 *
 * Caches the last dependency outputs (compared by reference) and the last
 * result, recomputing only when at least one dependency's output reference
 * has changed. This is deliberately reference-equality-only, not deep
 * equality: the store is updated immutably (immer produces new array/object
 * references on any real change), so reference equality is both correct
 * and O(1) per dependency — critical under high ticket-write volume.
 *
 * Supports 1, 2, or 3 input selectors, which covers every derived view this
 * app needs (column tickets, theme breakdowns, etc). Add an overload if a
 * future selector genuinely needs a 4th dependency.
 */
export type Selector<State, Result> = (state: State) => Result;

export function createSelector<State, A, Result>(
  dep0: Selector<State, A>,
  resultFn: (a: A) => Result,
): Selector<State, Result>;
export function createSelector<State, A, B, Result>(
  dep0: Selector<State, A>,
  dep1: Selector<State, B>,
  resultFn: (a: A, b: B) => Result,
): Selector<State, Result>;
export function createSelector<State, A, B, C, Result>(
  dep0: Selector<State, A>,
  dep1: Selector<State, B>,
  dep2: Selector<State, C>,
  resultFn: (a: A, b: B, c: C) => Result,
): Selector<State, Result>;
export function createSelector<State>(
  ...args: [...Selector<State, unknown>[], (...deps: unknown[]) => unknown]
): Selector<State, unknown> {
  const resultFn = args[args.length - 1] as (...deps: unknown[]) => unknown;
  const dependencies = args.slice(0, -1) as Selector<State, unknown>[];

  let lastDeps: unknown[] | undefined;
  let lastResult: unknown;
  let hasResult = false;

  return (state: State): unknown => {
    const nextDeps = dependencies.map((dep) => dep(state));

    const depsChanged =
      !hasResult ||
      !lastDeps ||
      nextDeps.some((dep, i) => dep !== lastDeps![i]);

    if (depsChanged) {
      lastResult = resultFn(...nextDeps);
      lastDeps = nextDeps;
      hasResult = true;
    }

    return lastResult;
  };
}
