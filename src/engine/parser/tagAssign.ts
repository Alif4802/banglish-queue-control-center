/**
 * Stage D — Urgency Tagging.
 *
 * Cheap, explainable heuristics run against the *raw* (pre-normalization)
 * text, since elongation/caps/punctuation intensity is itself the signal
 * here and normalization would destroy it.
 */
import type { TicketUrgency } from "@domain/ticket";

const ELONGATION_PATTERN = /(.)\1{2,}/g;
const EXCLAMATION_PATTERN = /!/g;
const QUESTION_PATTERN = /\?/g;
const LETTERS_PATTERN = /[^a-zA-Z]/g;
const CAPS_PATTERN = /[^A-Z]/g;

export interface UrgencySignals {
  elongationCount: number;
  exclamationCount: number;
  questionCount: number;
  /** 0–1 ratio of uppercase letters among all letters. */
  capsRatio: number;
}

export function computeUrgencySignals(rawText: string): UrgencySignals {
  const elongationMatches = rawText.match(ELONGATION_PATTERN) ?? [];
  const exclamationMatches = rawText.match(EXCLAMATION_PATTERN) ?? [];
  const questionMatches = rawText.match(QUESTION_PATTERN) ?? [];

  const letters = rawText.replace(LETTERS_PATTERN, "");
  const capsLetters = rawText.replace(CAPS_PATTERN, "");
  const capsRatio = letters.length > 0 ? capsLetters.length / letters.length : 0;

  return {
    elongationCount: elongationMatches.length,
    exclamationCount: exclamationMatches.length,
    questionCount: questionMatches.length,
    capsRatio: Math.round(capsRatio * 100) / 100,
  };
}

const URGENCY_WEIGHTS = {
  elongation: 1,
  exclamation: 1.5,
  question: 0.5,
  caps: 3,
} as const;

const HIGH_URGENCY_THRESHOLD = 4;
const MEDIUM_URGENCY_THRESHOLD = 1.5;

export function deriveUrgency(signals: UrgencySignals): TicketUrgency {
  const frustrationScore =
    signals.elongationCount * URGENCY_WEIGHTS.elongation +
    signals.exclamationCount * URGENCY_WEIGHTS.exclamation +
    signals.questionCount * URGENCY_WEIGHTS.question +
    signals.capsRatio * URGENCY_WEIGHTS.caps;

  if (frustrationScore >= HIGH_URGENCY_THRESHOLD) return "high";
  if (frustrationScore >= MEDIUM_URGENCY_THRESHOLD) return "medium";
  return "low";
}
