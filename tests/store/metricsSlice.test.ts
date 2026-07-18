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
  useAppStore.getState().resetMetrics();
});

describe("metricsSlice", () => {
  it("starts with zeroed-out metrics and a full theme breakdown at 0", () => {
    const state = useAppStore.getState();
    expect(state.queueDepth).toBe(0);
    expect(state.avgResolutionTimeMs).toBeNull();
    expect(state.lastComputedAt).toBeNull();
    expect(state.themeBreakdown).toHaveLength(5);
  });

  it("recomputeMetrics populates all fields from a ticket list", () => {
    const tickets = [
      makeTicket("1", { status: "open" }),
      makeTicket("2", { status: "resolved", createdAt: 0, resolvedAt: 5000 }),
    ];

    useAppStore.getState().recomputeMetrics(tickets);
    const state = useAppStore.getState();

    expect(state.queueDepth).toBe(1);
    expect(state.avgResolutionTimeMs).toBe(5000);
    expect(state.lastComputedAt).toBeTypeOf("number");
  });

  it("resetMetrics restores initial values", () => {
    useAppStore.getState().recomputeMetrics([makeTicket("1", { status: "resolved", resolvedAt: 100 })]);
    useAppStore.getState().resetMetrics();
    const state = useAppStore.getState();

    expect(state.queueDepth).toBe(0);
    expect(state.lastComputedAt).toBeNull();
  });
});
