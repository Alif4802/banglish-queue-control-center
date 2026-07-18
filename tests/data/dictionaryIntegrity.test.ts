import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  extractTopLevelObjectBlocks,
  findDuplicateKeysInRawJson,
  findInvalidWeights,
  findMalformedCanonicalValues,
  findUnreachableWeightedRoots,
} from "@engine/parser/dictionaryIntegrity";
import phoneticVariants from "@data/dictionaries/phonetic-variants.json";
import intentKeywords from "@data/dictionaries/intent-keywords.json";

// process.cwd() is the project root when vitest runs (not import.meta.url,
// which resolves to a Vite-transformed module URL rather than a plain
// file:// URL once this file passes through the transform pipeline).
const phoneticVariantsPath = resolve(process.cwd(), "src/data/dictionaries/phonetic-variants.json");
const intentKeywordsPath = resolve(process.cwd(), "src/data/dictionaries/intent-keywords.json");

describe("phonetic-variants.json integrity", () => {
  const rawText = readFileSync(phoneticVariantsPath, "utf-8");

  it("has no duplicate keys — a duplicate silently deletes the earlier entry", () => {
    expect(findDuplicateKeysInRawJson(rawText)).toEqual([]);
  });

  it("has only well-formed canonical values (lowercase, letters/digits/underscore only)", () => {
    expect(findMalformedCanonicalValues(phoneticVariants as Record<string, string>)).toEqual([]);
  });

  it("has a substantial vocabulary — regression guard against accidental data loss", () => {
    const entryCount = Object.keys(phoneticVariants).length;
    expect(entryCount).toBeGreaterThanOrEqual(140);
  });
});

describe("intent-keywords.json integrity", () => {
  const rawText = readFileSync(intentKeywordsPath, "utf-8");
  const blocks = extractTopLevelObjectBlocks(rawText);

  it("parses into exactly the four expected theme blocks", () => {
    expect(Array.from(blocks.keys()).sort()).toEqual(["Delivery", "Price", "Quality", "Refund"]);
  });

  it("has no duplicate keys within any single theme's keyword table", () => {
    for (const [theme, block] of blocks) {
      expect(findDuplicateKeysInRawJson(block), `duplicate key inside ${theme}`).toEqual([]);
    }
  });

  it("has no zero or non-finite weights", () => {
    expect(findInvalidWeights(intentKeywords as Record<string, Record<string, number>>)).toEqual(
      [],
    );
  });
});

describe("cross-dictionary consistency", () => {
  it("every weighted canonical root is reachable via phonetic-variants.json", () => {
    const unreachable = findUnreachableWeightedRoots(
      intentKeywords as Record<string, Record<string, number>>,
      phoneticVariants as Record<string, string>,
    );
    expect(unreachable).toEqual([]);
  });
});
