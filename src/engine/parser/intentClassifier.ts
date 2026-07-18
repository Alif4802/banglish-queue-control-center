/**
 * Stage C — Intent Classification.
 *
 * Scores canonical tokens against each theme's keyword-weight table.
 * This is deliberately a weighted sum, not a single-keyword match, so a
 * message that brushes against multiple themes still resolves to a
 * dominant one instead of an arbitrary first-match.
 */
import intentKeywords from "@data/dictionaries/intent-keywords.json";
import type { ThemeScore, TicketTheme } from "@domain/ticket";

type ScoredTheme = Exclude<TicketTheme, "Unclassified">;
type ThemeKeywordMap = Record<ScoredTheme, Record<string, number>>;

const KEYWORDS = intentKeywords as ThemeKeywordMap;
const THEMES = Object.keys(KEYWORDS) as ScoredTheme[];

/**
 * Minimum winning score required to commit to a theme. Below this, a
 * message routes to "Unclassified" rather than guessing — operators trust
 * the board more when low-signal messages are flagged, not silently
 * mis-routed.
 */
export const CLASSIFICATION_THRESHOLD = 2;

export interface ClassificationResult {
  theme: TicketTheme;
  /** 0–1. How dominant the winning theme's score was over the runner-up. */
  confidence: number;
  /** All themes, sorted by score descending. */
  themeScores: ThemeScore[];
  /** Canonical tokens that actually contributed weight to the winning theme. */
  matchedKeywords: string[];
}

export function classifyIntent(canonicalTokens: string[]): ClassificationResult {
  const rawScores = new Map<ScoredTheme, number>();
  const contributingTokens = new Map<ScoredTheme, Set<string>>();

  for (const theme of THEMES) {
    let score = 0;
    const contributors = new Set<string>();

    for (const token of canonicalTokens) {
      const weight = KEYWORDS[theme][token];
      if (weight) {
        score += weight;
        contributors.add(token);
      }
    }

    rawScores.set(theme, score);
    contributingTokens.set(theme, contributors);
  }

  const themeScores: ThemeScore[] = THEMES.map((theme) => ({
    theme,
    score: rawScores.get(theme) ?? 0,
  })).sort((a, b) => b.score - a.score);

  const top = themeScores[0];
  const runnerUp = themeScores[1];

  if (!top || top.score < CLASSIFICATION_THRESHOLD) {
    return {
      theme: "Unclassified",
      confidence: 0,
      themeScores,
      matchedKeywords: [],
    };
  }

  const spread = runnerUp ? top.score - runnerUp.score : top.score;
  const confidence = clamp01(spread / top.score);

  return {
    theme: top.theme,
    confidence: roundTo(confidence, 2),
    themeScores,
    matchedKeywords: Array.from(contributingTokens.get(top.theme) ?? []),
  };
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
