import { describe, expect, it, vi } from "vitest";
import { createSelector } from "@utils/memoize";

interface TestState {
  list: number[];
  multiplier: number;
}

describe("createSelector", () => {
  it("computes the correct result on first call", () => {
    const selectSum = createSelector(
      (s: TestState) => s.list,
      (list) => list.reduce((a, b) => a + b, 0),
    );
    expect(selectSum({ list: [1, 2, 3], multiplier: 1 })).toBe(6);
  });

  it("does not recompute when dependencies are reference-equal", () => {
    const resultFn = vi.fn((list: number[]) => list.reduce((a, b) => a + b, 0));
    const selectSum = createSelector((s: TestState) => s.list, resultFn);

    const sharedList = [1, 2, 3];
    selectSum({ list: sharedList, multiplier: 1 });
    selectSum({ list: sharedList, multiplier: 2 }); // multiplier isn't a dependency
    selectSum({ list: sharedList, multiplier: 3 });

    expect(resultFn).toHaveBeenCalledTimes(1);
  });

  it("recomputes when a dependency reference changes", () => {
    const resultFn = vi.fn((list: number[]) => list.reduce((a, b) => a + b, 0));
    const selectSum = createSelector((s: TestState) => s.list, resultFn);

    selectSum({ list: [1, 2, 3], multiplier: 1 });
    selectSum({ list: [4, 5, 6], multiplier: 1 });

    expect(resultFn).toHaveBeenCalledTimes(2);
  });

  it("supports two dependencies and recomputes if either changes", () => {
    const resultFn = vi.fn((list: number[], multiplier: number) =>
      list.reduce((a, b) => a + b, 0) * multiplier,
    );
    const selectScaled = createSelector(
      (s: TestState) => s.list,
      (s: TestState) => s.multiplier,
      resultFn,
    );

    const list = [1, 2, 3];
    expect(selectScaled({ list, multiplier: 2 })).toBe(12);
    expect(selectScaled({ list, multiplier: 2 })).toBe(12);
    expect(resultFn).toHaveBeenCalledTimes(1);

    expect(selectScaled({ list, multiplier: 3 })).toBe(18);
    expect(resultFn).toHaveBeenCalledTimes(2);
  });

  it("keeps independent caches for independently-created selector instances", () => {
    const makeSelector = () =>
      createSelector(
        (s: TestState) => s.list,
        (list) => list.length,
      );

    const selectorA = makeSelector();
    const selectorB = makeSelector();

    const state = { list: [1, 2], multiplier: 1 };
    expect(selectorA(state)).toBe(2);
    expect(selectorB(state)).toBe(2);
  });
});
