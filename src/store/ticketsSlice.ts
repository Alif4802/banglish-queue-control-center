/**
 * Tickets slice — the normalized core of the store.
 *
 * `byId` + per-status ID arrays (not one flat `Ticket[]`) so that:
 *   - single-ticket updates are O(1) (immer draft mutation on byId[id])
 *   - moving a ticket between Kanban columns is an array splice on small
 *     ID arrays, not a scan/filter of the entire ticket set
 *   - components can subscribe to just one column's ID array and re-render
 *     only when that specific array's reference changes
 */
import type { StateCreator } from "zustand";
import type { Ticket, TicketStatus } from "@domain/ticket";
import { TICKET_STATUSES } from "@domain/ticket";
import type { AppStore } from "./index";

export interface TicketsState {
  byId: Record<string, Ticket>;
  /** Insertion-ordered, oldest first. Source of truth for total ticket count / iteration order. */
  allIds: string[];
  /** Per-status ID arrays. Union of all four arrays should always equal allIds. */
  statusIndex: Record<TicketStatus, string[]>;
}

export interface TicketsActions {
  /** Ingest a batch of already-parsed tickets. Duplicate IDs are ignored (idempotent). */
  addTicketsBatch: (tickets: Ticket[]) => void;
  /** Move a ticket to a new status column, stamping updatedAt (and resolvedAt on resolve). */
  moveTicket: (id: string, toStatus: TicketStatus) => void;
  resetTickets: () => void;
}

export type TicketsSlice = TicketsState & TicketsActions;

function createEmptyStatusIndex(): Record<TicketStatus, string[]> {
  const index = {} as Record<TicketStatus, string[]>;
  for (const status of TICKET_STATUSES) {
    index[status] = [];
  }
  return index;
}

export const createTicketsSlice: StateCreator<
  AppStore,
  [["zustand/immer", never]],
  [],
  TicketsSlice
> = (set) => ({
  byId: {},
  allIds: [],
  statusIndex: createEmptyStatusIndex(),

  addTicketsBatch: (tickets) =>
    set((state) => {
      for (const ticket of tickets) {
        if (state.byId[ticket.id]) continue;
        state.byId[ticket.id] = ticket;
        state.allIds.push(ticket.id);
        state.statusIndex[ticket.status].push(ticket.id);
      }
    }),

  moveTicket: (id, toStatus) =>
    set((state) => {
      const ticket = state.byId[id];
      if (!ticket || ticket.status === toStatus) return;

      const fromArray = state.statusIndex[ticket.status];
      const index = fromArray.indexOf(id);
      if (index !== -1) fromArray.splice(index, 1);

      state.statusIndex[toStatus].push(id);

      ticket.status = toStatus;
      ticket.updatedAt = Date.now();
      if (toStatus === "resolved") {
        ticket.resolvedAt = Date.now();
      } else {
        delete ticket.resolvedAt;
      }
    }),

  resetTickets: () =>
    set((state) => {
      state.byId = {};
      state.allIds = [];
      state.statusIndex = createEmptyStatusIndex();
    }),
});
