import { describe, expect, it } from "vitest";
import { classifyIntent, CLASSIFICATION_THRESHOLD } from "@engine/parser/intentClassifier";

describe("classifyIntent", () => {
  it("classifies a clear delivery-themed token set as Delivery", () => {
    const result = classifyIntent(["bhai", "delivery", "bhai", "kobe", "asbe"]);
    expect(result.theme).toBe("Delivery");
    expect(result.matchedKeywords).toEqual(expect.arrayContaining(["delivery", "kobe", "asbe"]));
  });

  it("classifies a clear refund-themed token set as Refund, even with a delivery word present", () => {
    const result = classifyIntent(["refund", "hobe", "kobe"]);
    expect(result.theme).toBe("Refund");
  });

  it("classifies a quality-complaint token set as Quality", () => {
    const result = classifyIntent(["product", "ta", "kharap", "vejal"]);
    expect(result.theme).toBe("Quality");
  });

  it("classifies a price-complaint token set as Price", () => {
    const result = classifyIntent(["dam", "onek", "beshi"]);
    expect(result.theme).toBe("Price");
  });

  it("returns Unclassified with zero confidence when no theme reaches the threshold", () => {
    const result = classifyIntent(["ke", "bolechi", "amake"]);
    expect(result.theme).toBe("Unclassified");
    expect(result.confidence).toBe(0);
  });

  it("returns Unclassified when total signal sits exactly below threshold", () => {
    // "bhai" alone carries no weight in any theme table.
    const result = classifyIntent(["bhai"]);
    expect(result.theme).toBe("Unclassified");
  });

  it("never returns a winning theme scored below the classification threshold", () => {
    const result = classifyIntent(["hobe"]); // "hobe" alone only scores 1 point for Refund
    const winningScore = result.themeScores.find((t) => t.theme === result.theme)?.score ?? 0;
    if (result.theme !== "Unclassified") {
      expect(winningScore).toBeGreaterThanOrEqual(CLASSIFICATION_THRESHOLD);
    }
  });

  it("reduces the Quality score when a positive counter-signal ('bhalo') is present", () => {
    const negative = classifyIntent(["product", "ta", "kharap"]);
    const withPositive = classifyIntent(["product", "ta", "kharap", "bhalo"]);
    const negScore = negative.themeScores.find((t) => t.theme === "Quality")?.score ?? 0;
    const posScore = withPositive.themeScores.find((t) => t.theme === "Quality")?.score ?? 0;
    expect(posScore).toBeLessThan(negScore);
  });

  it("sorts themeScores in descending order", () => {
    const result = classifyIntent(["delivery", "asbe", "dam"]);
    const scores = result.themeScores.map((t) => t.score);
    const sorted = [...scores].sort((a, b) => b - a);
    expect(scores).toEqual(sorted);
  });
});
