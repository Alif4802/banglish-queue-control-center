/**
 * Store composition root.
 *
 * Follows Zustand's official "slices pattern": each slice is a self-
 * contained creator function that knows about the *combined* store type
 * (`AppStore`) so cross-slice reads are possible in principle, but by
 * convention each slice only reads/writes its own keys — see the comment
 * in metricsSlice.ts for why metrics deliberately breaks that convention
 * only via an explicit function argument, not a `get()` reach-across.
 */
import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { createTicketsSlice, type TicketsSlice } from "./ticketsSlice";
import { createUiSlice, type UiSlice } from "./uiSlice";
import { createMetricsSlice, type MetricsSlice } from "./metricsSlice";

export type AppStore = TicketsSlice & UiSlice & MetricsSlice;

export const useAppStore = create<AppStore>()(
  immer((...args) => ({
    ...createTicketsSlice(...args),
    ...createUiSlice(...args),
    ...createMetricsSlice(...args),
  })),
);
