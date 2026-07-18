import { describe, expect, it } from "vitest";
import {
  computeAvgResolutionTimeMs,
  computeQueueDepth,
  computeThemeBreakdown,
  computeThroughputPerMinute,
  computeUnclassifiedRate,
} from "@store/selectors/metricsSelectors";
import type { Ticket } from "@domain/ticket";

function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: "id",
    rawText: "raw",
    normalizedText: "raw",
    channel: "chat",
    status: "open",
    createdAt: 0,
    updatedAt: 0,
    meta: {
      theme: "Unclassified",
      confidence: 0,
      urgency: "low",
      canonicalTokens: [],
      matchedKeywords: [],
      themeScores: [],
    },
    ...overrides,
  };
}

describe("computeQueueDepth", () => {
  it("counts open and investigating tickets, excludes resolved", () => {
    const tickets = [
      makeTicket({ id: "1", status: "open" }),
      makeTicket({ id: "2", status: "investigating" }),
      makeTicket({ id: "3", status: "resolved" }),
    ];
    expect(computeQueueDepth(tickets)).toBe(2);
  });

  it("returns 0 for an empty list", () => {
    expect(computeQueueDepth([])).toBe(0);
  });
});

describe("computeAvgResolutionTimeMs", () => {
  it("returns null when no tickets are resolved", () => {
    const tickets = [makeTicket({ status: "open" })];
    expect(computeAvgResolutionTimeMs(tickets)).toBeNull();
  });

  it("averages resolution time across resolved tickets only", () => {
    const tickets = [
      makeTicket({ id: "1", status: "resolved", createdAt: 0, resolvedAt: 1000 }),
      makeTicket({ id: "2", status: "resolved", createdAt: 0, resolvedAt: 3000 }),
      makeTicket({ id: "3", status: "open", createdAt: 0 }),
    ];
    expect(computeAvgResolutionTimeMs(tickets)).toBe(2000);
  });
});

describe("computeThemeBreakdown", () => {
  it("returns all themes with zero counts for an empty list", () => {
    const breakdown = computeThemeBreakdown([]);
    expect(breakdown).toEqual([
      { theme: "Refund", count: 0 },
      { theme: "Delivery", count: 0 },
      { theme: "Quality", count: 0 },
      { theme: "Price", count: 0 },
      { theme: "Unclassified", count: 0 },
    ]);
  });

  it("counts tickets per theme in stable theme order", () => {
    const tickets = [
      makeTicket({ id: "1", meta: { ...makeTicket().meta, theme: "Refund" } }),
      makeTicket({ id: "2", meta: { ...makeTicket().meta, theme: "Refund" } }),
      makeTicket({ id: "3", meta: { ...makeTicket().meta, theme: "Delivery" } }),
    ];
    const breakdown = computeThemeBreakdown(tickets);
    expect(breakdown.find((b) => b.theme === "Refund")?.count).toBe(2);
    expect(breakdown.find((b) => b.theme === "Delivery")?.count).toBe(1);
    expect(breakdown.find((b) => b.theme === "Price")?.count).toBe(0);
  });
});

describe("computeUnclassifiedRate", () => {
  it("returns 0 for an empty list", () => {
    expect(computeUnclassifiedRate([])).toBe(0);
  });

  it("computes the fraction of unclassified tickets", () => {
    const tickets = [
      makeTicket({ id: "1", meta: { ...makeTicket().meta, theme: "Unclassified" } }),
      makeTicket({ id: "2", meta: { ...makeTicket().meta, theme: "Refund" } }),
      makeTicket({ id: "3", meta: { ...makeTicket().meta, theme: "Refund" } }),
      makeTicket({ id: "4", meta: { ...makeTicket().meta, theme: "Refund" } }),
    ];
    expect(computeUnclassifiedRate(tickets)).toBe(0.25);
  });
});

describe("computeThroughputPerMinute", () => {
  it("counts only tickets created within the trailing window", () => {
    const now = 100_000;
    const tickets = [
      makeTicket({ id: "1", createdAt: now - 90_000 }), // outside 60s window
      makeTicket({ id: "2", createdAt: now - 30_000 }), // inside
      makeTicket({ id: "3", createdAt: now - 1_000 }), // inside
    ];
    expect(computeThroughputPerMinute(tickets, 60_000, now)).toBe(2);
  });
});
