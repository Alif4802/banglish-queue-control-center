import { describe, expect, it } from "vitest";
import {
  findFuzzyCandidates,
  levenshteinDistance,
  resolveTokens,
} from "@engine/parser/phoneticMap";

describe("resolveTokens — unigram resolution", () => {
  it("maps known phonetic variants of 'bhai' to the canonical root", () => {
    const results = resolveTokens(["vai", "bhai", "vhai", "bhaii"]);
    expect(results.map((r) => r.canonical)).toEqual(["bhai", "bhai", "bhai", "bhai"]);
    expect(results.every((r) => r.matched)).toBe(true);
  });

  it("passes unresolved tokens through unchanged", () => {
    const [result] = resolveTokens(["xyzabc"]);
    expect(result.matched).toBe(false);
    expect(result.canonical).toBe("xyzabc");
    expect(result.method).toBe("unresolved");
  });

  it("resolves delivery-timing variants to their shared root", () => {
    const results = resolveTokens(["kbe", "kobe", "kbey"]);
    expect(results.map((r) => r.canonical)).toEqual(["kobe", "kobe", "kobe"]);
  });
});

describe("resolveTokens — bigram (negation) resolution", () => {
  it("prefers a 2-token dictionary match over two separate unigram lookups", () => {
    const results = resolveTokens(["dey", "nai"]);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ canonical: "dilo_na", method: "exact-bigram", width: 2 });
  });

  it("consumes both tokens of a matched bigram before continuing", () => {
    const results = resolveTokens(["product", "pathan", "nai", "bhai"]);
    expect(results.map((r) => r.canonical)).toEqual(["product", "pathaisen_na", "bhai"]);
  });

  it("falls back to unigram resolution when no bigram matches", () => {
    const results = resolveTokens(["refund", "hobe"]);
    expect(results.map((r) => r.canonical)).toEqual(["refund", "hobe"]);
    expect(results.every((r) => r.method === "exact-unigram")).toBe(true);
  });
});

describe("levenshteinDistance", () => {
  it("returns 0 for identical strings", () => {
    expect(levenshteinDistance("kharap", "kharap")).toBe(0);
  });

  it("counts a single substitution as distance 1", () => {
    expect(levenshteinDistance("kharap", "kharab")).toBe(1);
  });

  it("handles empty strings", () => {
    expect(levenshteinDistance("", "abc")).toBe(3);
    expect(levenshteinDistance("abc", "")).toBe(3);
  });
});

describe("findFuzzyCandidates", () => {
  it("finds a near-miss canonical root within the distance threshold", () => {
    const candidates = findFuzzyCandidates("kharrap", 2);
    expect(candidates.some((c) => c.root === "kharap")).toBe(true);
  });

  it("returns an empty list when nothing is close enough", () => {
    const candidates = findFuzzyCandidates("zzzzzzzzzz", 2);
    expect(candidates).toEqual([]);
  });
});
