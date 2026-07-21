import { describe, expect, it, beforeEach } from "vitest";
import { useQueueStore } from "@store/useQueueStore";
import type { Ticket } from "@domain/ticket";

const createMockTicket = (id: string, theme: any = "Refund"): Ticket => ({
  id,
  rawText: `mock message ${id}`,
  normalizedText: `mock message ${id}`,
  channel: "chat",
  status: "open",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  meta: {
    theme,
    confidence: 0.95,
    urgency: "low",
    canonicalTokens: ["mock"],
    matchedKeywords: ["mock"],
    themeScores: [{ theme: "Refund", score: 5 }],
  },
});

describe("useQueueStore", () => {
  beforeEach(() => {
    useQueueStore.getState().clearLogs();
  });

  it("should initialize with empty logs and default state", () => {
    const state = useQueueStore.getState();
    expect(state.logs).toEqual([]);
    expect(state.isPaused).toBe(false);
    expect(state.isHovered).toBe(false);
    expect(state.selectedThemeFilter).toBe("all");
    expect(state.searchQuery).toBe("");
    expect(state.stats.totalIngested).toBe(0);
    expect(state.stats.currentThroughputPerSec).toBe(0);
  });

  it("should append parsed logs and maintain correct total ingested metric", () => {
    const ticket1 = createMockTicket("ticket-1");
    const ticket2 = createMockTicket("ticket-2");

    useQueueStore.getState().addLogBatch([ticket1]);
    expect(useQueueStore.getState().logs).toEqual([ticket1]);
    expect(useQueueStore.getState().stats.totalIngested).toBe(1);

    useQueueStore.getState().addLogBatch([ticket2]);
    expect(useQueueStore.getState().logs).toEqual([ticket1, ticket2]);
    expect(useQueueStore.getState().stats.totalIngested).toBe(2);
  });

  it("should enforce a memory-safe 1,000 item ring-buffer cap on logs", () => {
    const initialBatch: Ticket[] = [];
    for (let i = 1; i <= 1005; i++) {
      initialBatch.push(createMockTicket(`ticket-${i}`));
    }

    useQueueStore.getState().addLogBatch(initialBatch);

    const state = useQueueStore.getState();
    expect(state.logs.length).toBe(1000);
    expect(state.stats.totalIngested).toBe(1005);
    // Should retain the LATEST 1000 items (tickets 6 to 1005)
    expect(state.logs[0].id).toBe("ticket-6");
    expect(state.logs[999].id).toBe("ticket-1005");
  });

  it("should support play/pause and hover toggles", () => {
    expect(useQueueStore.getState().isPaused).toBe(false);
    useQueueStore.getState().togglePause();
    expect(useQueueStore.getState().isPaused).toBe(true);

    expect(useQueueStore.getState().isHovered).toBe(false);
    useQueueStore.getState().setHovered(true);
    expect(useQueueStore.getState().isHovered).toBe(true);
  });

  it("should update filter parameters correctly", () => {
    useQueueStore.getState().setThemeFilter("Quality");
    expect(useQueueStore.getState().selectedThemeFilter).toBe("Quality");

    useQueueStore.getState().setSearchQuery("delivery");
    expect(useQueueStore.getState().searchQuery).toBe("delivery");
  });

  it("should support clear logs action", () => {
    const ticket = createMockTicket("ticket-1");
    useQueueStore.getState().addLogBatch([ticket]);
    useQueueStore.getState().clearLogs();

    const state = useQueueStore.getState();
    expect(state.logs).toEqual([]);
    expect(state.stats.totalIngested).toBe(0);
  });
});
