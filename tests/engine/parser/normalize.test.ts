import { describe, expect, it } from "vitest";
import {
  collapseElongations,
  collapseRepeatedPunctuation,
  normalize,
} from "@engine/parser/normalize";

describe("collapseElongations", () => {
  it("collapses 3+ repeated characters to 2", () => {
    expect(collapseElongations("kbeeeee")).toBe("kbee");
  });

  it("leaves exactly-2 repeats untouched", () => {
    expect(collapseElongations("bhaii")).toBe("bhaii");
  });

  it("leaves single characters untouched", () => {
    expect(collapseElongations("delivery")).toBe("delivery");
  });

  it("collapses multiple elongated runs in the same string", () => {
    expect(collapseElongations("plzzzz replyyyyy")).toBe("plzz replyy");
  });
});

describe("collapseRepeatedPunctuation", () => {
  it("collapses repeated question marks", () => {
    expect(collapseRepeatedPunctuation("kbe asbe???")).toBe("kbe asbe?");
  });

  it("collapses repeated exclamation marks", () => {
    expect(collapseRepeatedPunctuation("dorkar!!!")).toBe("dorkar!");
  });
});

describe("normalize", () => {
  it("lowercases, cleans, and tokenizes a chaotic Banglish message", () => {
    const result = normalize("Bhai Delivery VHAI kbe asbe??");
    expect(result.cleaned).toBe("bhai delivery vhai kbe asbe ?");
    expect(result.tokens).toEqual(["bhai", "delivery", "vhai", "kbe", "asbe", "?"]);
  });

  it("preserves the original raw string untouched", () => {
    const raw = "REFUND hobe KBEEEE???";
    const result = normalize(raw);
    expect(result.raw).toBe(raw);
  });

  it("strips emoji and disallowed symbols without crashing", () => {
    const result = normalize("delivery kbe asbe 😭😭😭 bhai");
    expect(result.tokens).toEqual(["delivery", "kbe", "asbe", "bhai"]);
  });

  it("handles empty and whitespace-only input", () => {
    expect(normalize("").tokens).toEqual([]);
    expect(normalize("    ").tokens).toEqual([]);
  });

  it("separates punctuation attached to the final word into its own token", () => {
    const result = normalize("refund hobe kbe?");
    expect(result.tokens).toEqual(["refund", "hobe", "kbe", "?"]);
  });
});
