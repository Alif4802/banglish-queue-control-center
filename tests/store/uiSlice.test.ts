import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "@store/index";

beforeEach(() => {
  useAppStore.getState().resetUi();
});

describe("uiSlice", () => {
  it("starts with no ticket selected and 'all' filters", () => {
    const state = useAppStore.getState();
    expect(state.selectedTicketId).toBeNull();
    expect(state.filters).toEqual({ theme: "all", urgency: "all" });
  });

  it("selectTicket updates the selected ticket ID", () => {
    useAppStore.getState().selectTicket("t1");
    expect(useAppStore.getState().selectedTicketId).toBe("t1");
    useAppStore.getState().selectTicket(null);
    expect(useAppStore.getState().selectedTicketId).toBeNull();
  });

  it("setThemeFilter and setUrgencyFilter update independently", () => {
    useAppStore.getState().setThemeFilter("Refund");
    expect(useAppStore.getState().filters.theme).toBe("Refund");
    expect(useAppStore.getState().filters.urgency).toBe("all");

    useAppStore.getState().setUrgencyFilter("high");
    expect(useAppStore.getState().filters.urgency).toBe("high");
    expect(useAppStore.getState().filters.theme).toBe("Refund");
  });

  it("toggleUnclassifiedLane flips the expanded flag", () => {
    const initial = useAppStore.getState().isUnclassifiedLaneExpanded;
    useAppStore.getState().toggleUnclassifiedLane();
    expect(useAppStore.getState().isUnclassifiedLaneExpanded).toBe(!initial);
  });

  it("setActiveDragId tracks the in-progress drag", () => {
    useAppStore.getState().setActiveDragId("t1");
    expect(useAppStore.getState().activeDragId).toBe("t1");
    useAppStore.getState().setActiveDragId(null);
    expect(useAppStore.getState().activeDragId).toBeNull();
  });

  it("resetUi restores all UI state to defaults", () => {
    useAppStore.getState().selectTicket("t1");
    useAppStore.getState().setThemeFilter("Price");
    useAppStore.getState().setActiveDragId("t1");

    useAppStore.getState().resetUi();
    const state = useAppStore.getState();
    expect(state.selectedTicketId).toBeNull();
    expect(state.filters).toEqual({ theme: "all", urgency: "all" });
    expect(state.activeDragId).toBeNull();
  });
});
