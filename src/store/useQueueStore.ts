import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import type { Ticket, TicketTheme } from "@domain/ticket";

export interface QueueState {
  logs: Ticket[];
  isPaused: boolean;
  isHovered: boolean;
  selectedThemeFilter: TicketTheme | "all";
  searchQuery: string;
  throughputHistory: number[];
  stats: {
    totalIngested: number;
    currentThroughputPerSec: number;
  };
}

export interface QueueActions {
  addLogBatch: (newLogs: Ticket[]) => void;
  togglePause: () => void;
  setHovered: (hovered: boolean) => void;
  setThemeFilter: (theme: TicketTheme | "all") => void;
  setSearchQuery: (query: string) => void;
  clearLogs: () => void;
  setThroughput: (throughput: number) => void;
}

export type QueueStore = QueueState & QueueActions;

export const useQueueStore = create<QueueStore>()(
  immer((set) => ({
    logs: [],
    isPaused: false,
    isHovered: false,
    selectedThemeFilter: "all",
    searchQuery: "",
    throughputHistory: Array(60).fill(0),
    stats: {
      totalIngested: 0,
      currentThroughputPerSec: 0,
    },

    addLogBatch: (newLogs) =>
      set((state) => {
        state.stats.totalIngested += newLogs.length;

        const combined = state.logs.concat(newLogs);
        if (combined.length > 1000) {
          state.logs = combined.slice(-1000);
        } else {
          state.logs = combined;
        }
      }),

    togglePause: () =>
      set((state) => {
        state.isPaused = !state.isPaused;
      }),

    setHovered: (hovered) =>
      set((state) => {
        state.isHovered = hovered;
      }),

    setThemeFilter: (theme) =>
      set((state) => {
        state.selectedThemeFilter = theme;
      }),

    setSearchQuery: (query) =>
      set((state) => {
        state.searchQuery = query;
      }),

    clearLogs: () =>
      set((state) => {
        state.logs = [];
        state.stats.totalIngested = 0;
        state.stats.currentThroughputPerSec = 0;
        state.throughputHistory = Array(60).fill(0);
      }),

    setThroughput: (throughput) =>
      set((state) => {
        state.stats.currentThroughputPerSec = throughput;
        state.throughputHistory.push(throughput);
        if (state.throughputHistory.length > 60) {
          state.throughputHistory.shift();
        }
      }),
  })),
);
export default useQueueStore;
