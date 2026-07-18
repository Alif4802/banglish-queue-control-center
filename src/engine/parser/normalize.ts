/**
 * Stage A — Normalization.
 *
 * Pure text cleaning. No dictionary lookups happen here — this stage only
 * makes the raw string *regular enough* for later stages to reason about.
 *
 * Order matters:
 *   1. lowercase + trim
 *   2. collapse character elongations ("kbeeeee" -> "kbee")
 *   3. collapse repeated punctuation ("??" -> "?")
 *   4. pad punctuation with spaces so it tokenizes as its own token
 *      ("asbe?" -> "asbe ?") instead of corrupting the last word
 *   5. strip anything outside the allowed character set
 *   6. collapse whitespace and tokenize
 */

/** 3+ repeated identical characters collapse to 2 ("kbeeeee" -> "kbee"). */
const ELONGATION_PATTERN = /(.)\1{2,}/g;

/** 2+ repeated identical punctuation collapses to a single instance. */
const REPEATED_PUNCTUATION_PATTERN = /([!?.,])\1+/g;

/** Punctuation gets isolated as its own token before stripping/splitting. */
const PUNCTUATION_SPACING_PATTERN = /([!?.,])/g;

/**
 * Allowed: ascii letters/digits, the Bangla Unicode block (in case a log
 * mixes in native-script words), whitespace, and a small punctuation set.
 * Everything else (emoji, stray symbols) is stripped rather than kept,
 * since it's noise for both phonetic matching and intent scoring.
 */
const ALLOWED_CHARS_PATTERN = /[^a-z0-9\u0980-\u09ff\s!?.,'-]/g;

const WHITESPACE_PATTERN = /\s+/g;

export interface NormalizedText {
  /** Untouched original string, kept for audit/debug display. */
  raw: string;
  /** Cleaned, single-spaced string. */
  cleaned: string;
  /** Whitespace-tokenized words/punctuation from `cleaned`. */
  tokens: string[];
}

export function collapseElongations(input: string): string {
  return input.replace(ELONGATION_PATTERN, "$1$1");
}

export function collapseRepeatedPunctuation(input: string): string {
  return input.replace(REPEATED_PUNCTUATION_PATTERN, "$1");
}

export function spacePunctuation(input: string): string {
  return input.replace(PUNCTUATION_SPACING_PATTERN, " $1 ");
}

export function stripDisallowedCharacters(input: string): string {
  return input.replace(ALLOWED_CHARS_PATTERN, " ");
}

export function normalize(rawText: string): NormalizedText {
  const lowered = rawText.toLowerCase().trim();
  const elongationCollapsed = collapseElongations(lowered);
  const punctuationCollapsed = collapseRepeatedPunctuation(elongationCollapsed);
  const spaced = spacePunctuation(punctuationCollapsed);
  const stripped = stripDisallowedCharacters(spaced);
  const cleaned = stripped.replace(WHITESPACE_PATTERN, " ").trim();
  const tokens = cleaned.length > 0 ? cleaned.split(" ").filter(Boolean) : [];

  return { raw: rawText, cleaned, tokens };
}
