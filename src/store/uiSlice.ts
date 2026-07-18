/**
 * UI slice — transient interaction/view state.
 *
 * Kept separate from `ticketsSlice` so that, e.g., opening a ticket detail
 * panel or toggling a filter never re-renders anything subscribed only to
 * ticket data, and vice versa.
 */
import type { StateCreator } from "zustand";
import type { TicketTheme, TicketUrgency } from "@domain/ticket";
import type { AppStore } from "./index";

export interface UiFilters {
  theme: TicketTheme | "all";
  urgency: TicketUrgency | "all";
}

export interface UiState {
  selectedTicketId: string | null;
  filters: UiFilters;
  isUnclassifiedLaneExpanded: boolean;
  /** Ticket ID currently being dragged in the Kanban board, or null when idle. */
  activeDragId: string | null;
}

export interface UiActions {
  selectTicket: (id: string | null) => void;
  setThemeFilter: (theme: TicketTheme | "all") => void;
  setUrgencyFilter: (urgency: TicketUrgency | "all") => void;
  toggleUnclassifiedLane: () => void;
  setActiveDragId: (id: string | null) => void;
  resetUi: () => void;
}

export type UiSlice = UiState & UiActions;

const initialUiState: UiState = {
  selectedTicketId: null,
  filters: { theme: "all", urgency: "all" },
  isUnclassifiedLaneExpanded: true,
  activeDragId: null,
};

export const createUiSlice: StateCreator<
  AppStore,
  [["zustand/immer", never]],
  [],
  UiSlice
> = (set) => ({
  ...initialUiState,

  selectTicket: (id) =>
    set((state) => {
      state.selectedTicketId = id;
    }),

  setThemeFilter: (theme) =>
    set((state) => {
      state.filters.theme = theme;
    }),

  setUrgencyFilter: (urgency) =>
    set((state) => {
      state.filters.urgency = urgency;
    }),

  toggleUnclassifiedLane: () =>
    set((state) => {
      state.isUnclassifiedLaneExpanded = !state.isUnclassifiedLaneExpanded;
    }),

  setActiveDragId: (id) =>
    set((state) => {
      state.activeDragId = id;
    }),

  resetUi: () =>
    set((state) => {
      Object.assign(state, initialUiState);
    }),
});
