import { describe, expect, it } from "vitest";
import {
  makeSelectColumnTickets,
  selectAllTickets,
  selectUnclassifiedOpenTickets,
} from "@store/selectors/columnSelectors";
import type { Ticket, TicketStatus } from "@domain/ticket";
import type { TicketsStateLike } from "@store/selectors/columnSelectors";

function makeTicket(id: string, status: TicketStatus, theme: Ticket["meta"]["theme"] = "Refund"): Ticket {
  return {
    id,
    rawText: "raw",
    normalizedText: "raw",
    channel: "chat",
    status,
    createdAt: 0,
    updatedAt: 0,
    meta: {
      theme,
      confidence: theme === "Unclassified" ? 0 : 0.8,
      urgency: "low",
      canonicalTokens: [],
      matchedKeywords: [],
      themeScores: [],
    },
  };
}

function makeState(tickets: Ticket[]): TicketsStateLike {
  const byId: Record<string, Ticket> = {};
  const statusIndex: Record<TicketStatus, string[]> = { open: [], investigating: [], resolved: [] };

  for (const ticket of tickets) {
    byId[ticket.id] = ticket;
    statusIndex[ticket.status].push(ticket.id);
  }

  return { byId, statusIndex };
}

describe("makeSelectColumnTickets", () => {
  it("returns only tickets belonging to the requested status", () => {
    const state = makeState([
      makeTicket("1", "open"),
      makeTicket("2", "investigating"),
      makeTicket("3", "resolved"),
      makeTicket("4", "open"),
    ]);

    const selectOpen = makeSelectColumnTickets("open");
    expect(selectOpen(state).map((t) => t.id)).toEqual(["1", "4"]);
  });

  it("preserves statusIndex order within a column", () => {
    const state = makeState([makeTicket("z", "open"), makeTicket("a", "open")]);
    const selectOpen = makeSelectColumnTickets("open");
    expect(selectOpen(state).map((t) => t.id)).toEqual(["z", "a"]);
  });

  it("returns an empty array for an empty column", () => {
    const state = makeState([makeTicket("1", "resolved")]);
    const selectOpen = makeSelectColumnTickets("open");
    expect(selectOpen(state)).toEqual([]);
  });
});

describe("selectUnclassifiedOpenTickets", () => {
  it("returns only open tickets whose theme is Unclassified", () => {
    const state = makeState([
      makeTicket("1", "open", "Unclassified"),
      makeTicket("2", "open", "Refund"),
      makeTicket("3", "investigating", "Unclassified"), // wrong status, excluded
      makeTicket("4", "open", "Unclassified"),
    ]);

    expect(selectUnclassifiedOpenTickets(state).map((t) => t.id)).toEqual(["1", "4"]);
  });
});

describe("selectAllTickets", () => {
  it("returns every ticket regardless of status", () => {
    const state = makeState([makeTicket("1", "open"), makeTicket("2", "resolved")]);
    expect(selectAllTickets(state).map((t) => t.id).sort()).toEqual(["1", "2"]);
  });
});
