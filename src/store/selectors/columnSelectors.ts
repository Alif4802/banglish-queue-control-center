/**
 * Memoized derived views over the normalized tickets slice.
 *
 * Components should read through these rather than mapping `allIds` to
 * `Ticket[]` inline in the render body — that would allocate a brand new
 * array every render (breaking React.memo / useShallow downstream) even
 * when nothing actually changed.
 */
import { createSelector } from "@utils/memoize";
import type { Ticket, TicketStatus } from "@domain/ticket";

export interface TicketsStateLike {
  byId: Record<string, Ticket>;
  statusIndex: Record<TicketStatus, string[]>;
}

function selectByIdMap(state: TicketsStateLike): Record<string, Ticket> {
  return state.byId;
}

function selectStatusIndex(state: TicketsStateLike): Record<TicketStatus, string[]> {
  return state.statusIndex;
}

/**
 * Factory, not a singleton selector — call once per column (e.g. at module
 * scope: `const selectOpenColumn = makeSelectColumnTickets("open")`) so
 * each column gets its own independent memo cache. Sharing one selector
 * instance across columns would thrash the cache every render.
 */
export function makeSelectColumnTickets(status: TicketStatus) {
  return createSelector(selectStatusIndex, selectByIdMap, (statusIndex, byId) =>
    statusIndex[status].map((id) => byId[id]).filter((t): t is Ticket => Boolean(t)),
  );
}

export const selectOpenTickets = makeSelectColumnTickets("open");
export const selectInvestigatingTickets = makeSelectColumnTickets("investigating");
export const selectResolvedTickets = makeSelectColumnTickets("resolved");

/**
 * The "Unclassified" swimlane is a filtered *view*, not a fourth physical
 * status — a ticket's status (open/investigating/resolved) is independent
 * of whether the classifier could confidently theme it. Deriving this
 * instead of storing a redundant column avoids a second source of truth
 * that could drift out of sync with statusIndex.
 */
export const selectUnclassifiedOpenTickets = createSelector(
  selectStatusIndex,
  selectByIdMap,
  (statusIndex, byId) =>
    statusIndex.open
      .map((id) => byId[id])
      .filter((t): t is Ticket => Boolean(t) && t.meta.theme === "Unclassified"),
);

export function selectAllTickets(state: TicketsStateLike): Ticket[] {
  return Object.values(state.byId);
}
