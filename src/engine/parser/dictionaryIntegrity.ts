/**
 * Data-quality validation for the hand-authored dictionaries.
 *
 * `phonetic-variants.json` and `intent-keywords.json` are edited by hand
 * and will keep growing. This module exists to catch the failure mode
 * that's easy to introduce silently: `JSON.parse` keeps only the LAST
 * occurrence of a duplicate key with zero error or warning, so a
 * copy-paste mistake while adding entry #140 can quietly delete entry #40
 * with no visible symptom except classification accuracy getting worse
 * over time for reasons nobody can see in a diff review. These functions
 * operate on raw file text (parsing already destroys the evidence of a
 * duplicate) plus the parsed dictionaries for cross-consistency checks.
 */

export interface DuplicateKeyReport {
  key: string;
  occurrences: number;
}

/**
 * Scans raw JSON text for string keys (`"key":`) that appear more than
 * once. Deliberately a simple regex scan over a flat block of text rather
 * than a full JSON tokenizer — sufficient for these dictionary files, and
 * dependency-free. Callers are responsible for passing text that
 * represents a single flat scope (see `extractTopLevelObjectBlocks` for
 * nested files, where cross-block key repeats are often intentional).
 */
export function findDuplicateKeysInRawJson(rawText: string): DuplicateKeyReport[] {
  const keyPattern = /"((?:[^"\\]|\\.)*)"\s*:/g;
  const counts = new Map<string, number>();
  let match: RegExpExecArray | null;

  while ((match = keyPattern.exec(rawText)) !== null) {
    const key = match[1];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([key, occurrences]) => ({ key, occurrences }));
}

/**
 * Extracts the raw text of each direct child object at the top level of a
 * JSON object (one nesting level), keyed by that child's own key. Used to
 * scan for duplicate keys *within* each theme's keyword table without
 * flagging intentional cross-theme repeats (e.g. "taka" legitimately
 * scoring in both Refund and Price) as false positives.
 */
export function extractTopLevelObjectBlocks(rawText: string): Map<string, string> {
  const blocks = new Map<string, string>();
  const keyPattern = /"((?:[^"\\]|\\.)*)"\s*:\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = keyPattern.exec(rawText)) !== null) {
    const key = match[1];
    const braceStart = match.index + match[0].length - 1;
    let depth = 0;
    let end = -1;

    for (let i = braceStart; i < rawText.length; i += 1) {
      if (rawText[i] === "{") depth += 1;
      else if (rawText[i] === "}") {
        depth -= 1;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }

    if (end !== -1) {
      blocks.set(key, rawText.slice(braceStart, end + 1));
    }
  }

  return blocks;
}

/**
 * A canonical value must be a single well-formed token (lowercase
 * letters/digits/underscore only) — never containing spaces, since every
 * downstream consumer (the classifier's keyword lookup, the UI's token
 * chips) treats a canonical value as one atomic unit. Keys are allowed to
 * contain spaces (bigram source phrases like "dey nai"); values are not.
 */
const WELL_FORMED_CANONICAL_TOKEN = /^[a-z0-9_]+$/;

export function findMalformedCanonicalValues(
  phoneticVariants: Record<string, string>,
): string[] {
  return Array.from(new Set(Object.values(phoneticVariants))).filter(
    (value) => !WELL_FORMED_CANONICAL_TOKEN.test(value),
  );
}

/**
 * Every canonical root that carries classification weight should be
 * reachable via phonetic-variants.json — either as an explicit identity
 * mapping ("refund": "refund") or as the target of at least one real
 * variant spelling. A weighted root with no entry anywhere is usually a
 * typo: the weight is dead code that can only ever fire if a user happens
 * to type that exact canonical spelling verbatim (pass-through fallback),
 * which defeats the point of having a phonetic layer at all.
 */
export function findUnreachableWeightedRoots(
  intentKeywords: Record<string, Record<string, number>>,
  phoneticVariants: Record<string, string>,
): string[] {
  const reachableRoots = new Set(Object.values(phoneticVariants));
  const weightedRoots = new Set<string>();

  for (const themeWeights of Object.values(intentKeywords)) {
    for (const root of Object.keys(themeWeights)) {
      weightedRoots.add(root);
    }
  }

  return Array.from(weightedRoots)
    .filter((root) => !reachableRoots.has(root))
    .sort();
}

/**
 * A zero weight is inert (it can never move a score) and a non-finite
 * weight is a JSON authoring mistake — both are worth failing loudly on
 * rather than letting them sit silently in the data.
 */
export function findInvalidWeights(
  intentKeywords: Record<string, Record<string, number>>,
): string[] {
  const problems: string[] = [];

  for (const [theme, weights] of Object.entries(intentKeywords)) {
    for (const [root, weight] of Object.entries(weights)) {
      if (!Number.isFinite(weight) || weight === 0) {
        problems.push(`${theme}.${root} = ${weight}`);
      }
    }
  }

  return problems;
}
