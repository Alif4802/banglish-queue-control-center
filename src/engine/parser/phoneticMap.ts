/**
 * Stage B — Phonetic Variant Resolution.
 *
 * Maps inconsistent transliterations ("vai" / "bhai" / "vhai") to a single
 * canonical root token that the classifier's dictionary knows about.
 *
 * Hot path is a flat O(1) map lookup — no runtime fuzzy matching. A small
 * set of negation patterns are two words wide ("dey nai", "pathan nai"),
 * so resolution greedily tries a 2-token window before falling back to a
 * single token.
 */
import phoneticVariants from "@data/dictionaries/phonetic-variants.json";

const VARIANT_MAP: Record<string, string> = phoneticVariants;

export type ResolutionMethod = "exact-bigram" | "exact-unigram" | "unresolved";

export interface PhoneticResolution {
  /** The original token(s) as they appeared (joined by a space for bigrams). */
  token: string;
  /** The canonical root this token resolved to (falls back to the raw token). */
  canonical: string;
  matched: boolean;
  method: ResolutionMethod;
  /** How many source tokens this resolution consumed (1 or 2). */
  width: 1 | 2;
}

function resolveUnigram(token: string): PhoneticResolution {
  const canonical = VARIANT_MAP[token];
  if (canonical) {
    return { token, canonical, matched: true, method: "exact-unigram", width: 1 };
  }
  return { token, canonical: token, matched: false, method: "unresolved", width: 1 };
}

/**
 * Resolves a full token stream, preferring 2-token (bigram) dictionary
 * matches over single-token matches so negation phrases resolve as one
 * semantic unit (e.g. "dey nai" -> "dilo_na") instead of two unrelated,
 * unmatched tokens.
 */
export function resolveTokens(tokens: string[]): PhoneticResolution[] {
  const resolutions: PhoneticResolution[] = [];
  let i = 0;

  while (i < tokens.length) {
    if (i + 1 < tokens.length) {
      const bigram = `${tokens[i]} ${tokens[i + 1]}`;
      const bigramCanonical = VARIANT_MAP[bigram];
      if (bigramCanonical) {
        resolutions.push({
          token: bigram,
          canonical: bigramCanonical,
          matched: true,
          method: "exact-bigram",
          width: 2,
        });
        i += 2;
        continue;
      }
    }

    resolutions.push(resolveUnigram(tokens[i]));
    i += 1;
  }

  return resolutions;
}

// ---------------------------------------------------------------------------
// Fuzzy fallback — NOT used in the steady-state parsing hot path.
//
// Intended for an offline/debug "learn mode": run unresolved tokens through
// this to surface near-miss candidates for a human to promote into
// phonetic-variants.json. Keeping this out of the hot path is what keeps
// per-token resolution O(1) under live load.
// ---------------------------------------------------------------------------

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let previousRow = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i += 1) {
    const currentRow = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
      currentRow.push(
        Math.min(
          currentRow[j - 1] + 1, // insertion
          previousRow[j] + 1, // deletion
          previousRow[j - 1] + substitutionCost, // substitution
        ),
      );
    }
    previousRow = currentRow;
  }

  return previousRow[b.length];
}

export interface FuzzyCandidate {
  root: string;
  distance: number;
}

/**
 * Finds canonical roots within `maxDistance` edits of an unresolved token.
 * Used only by tooling/debug surfaces, never during live ticket parsing.
 */
export function findFuzzyCandidates(token: string, maxDistance = 2): FuzzyCandidate[] {
  const canonicalRoots = new Set(Object.values(VARIANT_MAP));
  const candidates: FuzzyCandidate[] = [];

  for (const root of canonicalRoots) {
    if (Math.abs(root.length - token.length) > maxDistance) continue;
    const distance = levenshteinDistance(token, root);
    if (distance <= maxDistance) {
      candidates.push({ root, distance });
    }
  }

  return candidates.sort((a, b) => a.distance - b.distance);
}
