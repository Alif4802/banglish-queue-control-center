import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "@store/index";
import type { Ticket } from "@domain/ticket";

function makeTicket(id: string, overrides: Partial<Ticket> = {}): Ticket {
  return {
    id,
    rawText: "raw",
    normalizedText: "raw",
    channel: "chat",
    status: "open",
    createdAt: 0,
    updatedAt: 0,
    meta: {
      theme: "Refund",
      confidence: 0.8,
      urgency: "low",
      canonicalTokens: [],
      matchedKeywords: [],
      themeScores: [],
    },
    ...overrides,
  };
}

beforeEach(() => {
  useAppStore.getState().resetTickets();
});

describe("addTicketsBatch", () => {
  it("adds new tickets to byId, allIds, and the matching status bucket", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1"), makeTicket("2")]);
    const state = useAppStore.getState();

    expect(Object.keys(state.byId)).toEqual(["1", "2"]);
    expect(state.allIds).toEqual(["1", "2"]);
    expect(state.statusIndex.open).toEqual(["1", "2"]);
  });

  it("is idempotent — re-adding an existing ID is a no-op", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1")]);
    useAppStore.getState().addTicketsBatch([makeTicket("1"), makeTicket("2")]);
    const state = useAppStore.getState();

    expect(state.allIds).toEqual(["1", "2"]);
    expect(state.statusIndex.open).toEqual(["1", "2"]);
  });

  it("routes tickets into the status bucket matching their own status field", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1", { status: "investigating" })]);
    const state = useAppStore.getState();

    expect(state.statusIndex.investigating).toEqual(["1"]);
    expect(state.statusIndex.open).toEqual([]);
  });
});

describe("moveTicket", () => {
  it("moves a ticket's ID from the old status bucket to the new one", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1", { status: "open" })]);
    useAppStore.getState().moveTicket("1", "investigating");
    const state = useAppStore.getState();

    expect(state.statusIndex.open).toEqual([]);
    expect(state.statusIndex.investigating).toEqual(["1"]);
    expect(state.byId["1"].status).toBe("investigating");
  });

  it("stamps resolvedAt when moving to resolved, and clears it when moved away again", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1")]);
    useAppStore.getState().moveTicket("1", "resolved");
    expect(useAppStore.getState().byId["1"].resolvedAt).toBeTypeOf("number");

    useAppStore.getState().moveTicket("1", "open");
    expect(useAppStore.getState().byId["1"].resolvedAt).toBeUndefined();
  });

  it("is a no-op for an unknown ticket ID", () => {
    const before = useAppStore.getState();
    useAppStore.getState().moveTicket("does-not-exist", "resolved");
    const after = useAppStore.getState();
    expect(after.byId).toEqual(before.byId);
  });

  it("is a no-op when moving to the same status", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1", { status: "open" })]);
    const updatedAtBefore = useAppStore.getState().byId["1"].updatedAt;
    useAppStore.getState().moveTicket("1", "open");
    expect(useAppStore.getState().byId["1"].updatedAt).toBe(updatedAtBefore);
    expect(useAppStore.getState().statusIndex.open).toEqual(["1"]);
  });
});

describe("resetTickets", () => {
  it("clears all ticket state back to empty", () => {
    useAppStore.getState().addTicketsBatch([makeTicket("1")]);
    useAppStore.getState().resetTickets();
    const state = useAppStore.getState();

    expect(state.byId).toEqual({});
    expect(state.allIds).toEqual([]);
    expect(state.statusIndex).toEqual({ open: [], investigating: [], resolved: [] });
  });
});
