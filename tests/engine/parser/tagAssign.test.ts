import { describe, expect, it } from "vitest";
import { computeUrgencySignals, deriveUrgency } from "@engine/parser/tagAssign";

describe("computeUrgencySignals", () => {
  it("counts letter elongation runs", () => {
    const signals = computeUrgencySignals("plzzzz reply kobeeee");
    expect(signals.elongationCount).toBe(2); // "zzzz", "eeee"
  });

  it("counts exclamation and question marks individually", () => {
    const signals = computeUrgencySignals("wait really? are you sure? yes!");
    expect(signals.exclamationCount).toBe(1);
    expect(signals.questionCount).toBe(2);
  });

  it("also counts a run of 3+ repeated punctuation as an elongation, since spammed punctuation is itself a frustration signal", () => {
    // "???" is a same-character run of length 3, which satisfies the same
    // regex used for letter elongation, by design.
    const signals = computeUrgencySignals("kobeeee???");
    expect(signals.elongationCount).toBe(2); // "eeee", "???"
    expect(signals.questionCount).toBe(3);
  });

  it("computes a caps ratio of 0 for all-lowercase text", () => {
    const signals = computeUrgencySignals("bhai delivery kbe asbe");
    expect(signals.capsRatio).toBe(0);
  });

  it("computes a caps ratio of 1 for fully uppercase text", () => {
    const signals = computeUrgencySignals("REFUND DEN");
    expect(signals.capsRatio).toBe(1);
  });

  it("ignores non-letter characters when computing caps ratio", () => {
    const signals = computeUrgencySignals("ORDER #12345!!!");
    expect(signals.capsRatio).toBe(1);
  });
});

describe("deriveUrgency", () => {
  it("classifies a calm, plain message as low urgency", () => {
    const urgency = deriveUrgency({
      elongationCount: 0,
      exclamationCount: 0,
      questionCount: 1,
      capsRatio: 0,
    });
    expect(urgency).toBe("low");
  });

  it("classifies moderate frustration signals as medium urgency", () => {
    const urgency = deriveUrgency({
      elongationCount: 1,
      exclamationCount: 1,
      questionCount: 0,
      capsRatio: 0,
    });
    expect(urgency).toBe("medium");
  });

  it("classifies heavy elongation + caps + exclamation as high urgency", () => {
    const urgency = deriveUrgency({
      elongationCount: 2,
      exclamationCount: 2,
      questionCount: 1,
      capsRatio: 0.8,
    });
    expect(urgency).toBe("high");
  });
});
