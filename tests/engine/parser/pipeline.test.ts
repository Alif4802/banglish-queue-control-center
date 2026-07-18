import { describe, expect, it } from "vitest";
import { parseBatch, parseRawEvent } from "@engine/parser/pipeline";

describe("parseRawEvent", () => {
  it("parses 'bhai delivery vhai kbe asbe?' as a Delivery ticket", () => {
    const ticket = parseRawEvent({
      id: "t1",
      rawText: "bhai delivery vhai kbe asbe?",
      channel: "chat",
      emittedAt: 1000,
    });

    expect(ticket.meta.theme).toBe("Delivery");
    expect(ticket.status).toBe("open");
    expect(ticket.id).toBe("t1");
    expect(ticket.createdAt).toBe(1000);
    expect(ticket.meta.confidence).toBeGreaterThan(0);
  });

  it("parses 'refund hobe kbe? text parsing logic' as a Refund ticket", () => {
    const ticket = parseRawEvent({
      id: "t2",
      rawText: "refund hobe kbe? text parsing logic",
      channel: "chat",
      emittedAt: 2000,
    });

    expect(ticket.meta.theme).toBe("Refund");
  });

  it("parses an elongated, all-caps, punctuation-heavy message as high urgency", () => {
    const ticket = parseRawEvent({
      id: "t3",
      rawText: "PRODUCT TA KHARAAAAP!!! REFUND DEN EKHUNI!!!",
      channel: "chat",
      emittedAt: 3000,
    });

    expect(ticket.meta.urgency).toBe("high");
  });

  it("routes low-signal chit-chat to Unclassified rather than guessing", () => {
    const ticket = parseRawEvent({
      id: "t4",
      rawText: "apu kemon acho aj",
      channel: "chat",
      emittedAt: 4000,
    });

    expect(ticket.meta.theme).toBe("Unclassified");
  });

  it("preserves the original raw text alongside the normalized version", () => {
    const raw = "Bhai Delivery VHAI kbe asbe??";
    const ticket = parseRawEvent({ id: "t5", rawText: raw, channel: "sms", emittedAt: 5000 });
    expect(ticket.rawText).toBe(raw);
    expect(ticket.normalizedText).not.toBe(raw);
  });

  it("sets createdAt and updatedAt to the same value on initial parse", () => {
    const ticket = parseRawEvent({
      id: "t6",
      rawText: "dam onek beshi",
      channel: "email",
      emittedAt: 6000,
    });
    expect(ticket.createdAt).toBe(ticket.updatedAt);
  });
});

describe("parseBatch", () => {
  it("parses multiple raw events in input order", () => {
    const tickets = parseBatch([
      { id: "a", rawText: "delivery kbe asbe", channel: "chat", emittedAt: 1 },
      { id: "b", rawText: "refund ferot den", channel: "chat", emittedAt: 2 },
      { id: "c", rawText: "product ta kharap", channel: "chat", emittedAt: 3 },
    ]);

    expect(tickets.map((t) => t.id)).toEqual(["a", "b", "c"]);
    expect(tickets[0].meta.theme).toBe("Delivery");
    expect(tickets[1].meta.theme).toBe("Refund");
    expect(tickets[2].meta.theme).toBe("Quality");
  });

  it("returns an empty array for an empty batch", () => {
    expect(parseBatch([])).toEqual([]);
  });
});
