/**
 * Metrics slice — cached analytics aggregates.
 *
 * Deliberately NOT derived via a selector that recomputes on every read.
 * Per the performance strategy (product spec §3.3), analytics recompute is
 * decoupled from ticket-write frequency: something external (a hook on a
 * fixed interval, e.g. `useMetricsTicker`) calls `recomputeMetrics(tickets)`
 * on a throttled cadence, and every other reader just reads the cached
 * numbers already sitting in state. This slice takes the ticket list as a
 * parameter rather than reaching into `ticketsSlice` itself, so the two
 * slices stay decoupled — the cross-slice read happens once, at the call
 * site, not on every metrics access.
 */
import type { StateCreator } from "zustand";
import type { Ticket } from "@domain/ticket";
import {
  computeAvgResolutionTimeMs,
  computeQueueDepth,
  computeThemeBreakdown,
  computeThroughputPerMinute,
  computeUnclassifiedRate,
  type ThemeBreakdownEntry,
} from "./selectors/metricsSelectors";
import type { AppStore } from "./index";

export interface MetricsState {
  queueDepth: number;
  avgResolutionTimeMs: number | null;
  themeBreakdown: ThemeBreakdownEntry[];
  unclassifiedRate: number;
  throughputPerMinute: number;
  lastComputedAt: number | null;
}

export interface MetricsActions {
  recomputeMetrics: (tickets: readonly Ticket[]) => void;
  resetMetrics: () => void;
}

export type MetricsSlice = MetricsState & MetricsActions;

const initialMetricsState: MetricsState = {
  queueDepth: 0,
  avgResolutionTimeMs: null,
  themeBreakdown: computeThemeBreakdown([]),
  unclassifiedRate: 0,
  throughputPerMinute: 0,
  lastComputedAt: null,
};

export const createMetricsSlice: StateCreator<
  AppStore,
  [["zustand/immer", never]],
  [],
  MetricsSlice
> = (set) => ({
  ...initialMetricsState,

  recomputeMetrics: (tickets) =>
    set((state) => {
      state.queueDepth = computeQueueDepth(tickets);
      state.avgResolutionTimeMs = computeAvgResolutionTimeMs(tickets);
      state.themeBreakdown = computeThemeBreakdown(tickets);
      state.unclassifiedRate = computeUnclassifiedRate(tickets);
      state.throughputPerMinute = computeThroughputPerMinute(tickets);
      state.lastComputedAt = Date.now();
    }),

  resetMetrics: () =>
    set((state) => {
      Object.assign(state, initialMetricsState, { themeBreakdown: computeThemeBreakdown([]) });
    }),
});
