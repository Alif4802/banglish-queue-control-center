/**
 * Core domain model for a parsed support ticket.
 *
 * These types are intentionally framework-agnostic — no React, no Zustand.
 * The `engine/` layer and the `store/` layer both depend on this file;
 * this file depends on nothing.
 */

export type TicketTheme = "Refund" | "Delivery" | "Quality" | "Price" | "Unclassified";

export type TicketStatus = "open" | "investigating" | "resolved";

export type TicketUrgency = "low" | "medium" | "high";

export type TicketChannel = "chat" | "sms" | "email";

/** Score for a single theme, produced by the intent classifier. */
export interface ThemeScore {
  theme: Exclude<TicketTheme, "Unclassified">;
  score: number;
}

/** Everything the parser pipeline derived from the raw text. */
export interface ParsedTicketMeta {
  theme: TicketTheme;
  /** 0–1. How dominant the winning theme was over the runner-up. */
  confidence: number;
  urgency: TicketUrgency;
  /** Tokens after phonetic resolution, in original order. */
  canonicalTokens: string[];
  /** Canonical tokens that actually contributed to the winning score. */
  matchedKeywords: string[];
  /** Full per-theme score breakdown — useful for an operator "why" tooltip. */
  themeScores: ThemeScore[];
}

/** A fully processed ticket, ready for the store and UI. */
export interface Ticket {
  id: string;
  rawText: string;
  normalizedText: string;
  channel: TicketChannel;
  status: TicketStatus;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
  meta: ParsedTicketMeta;
}

export const TICKET_THEMES: readonly TicketTheme[] = [
  "Refund",
  "Delivery",
  "Quality",
  "Price",
  "Unclassified",
];

export const TICKET_STATUSES: readonly TicketStatus[] = ["open", "investigating", "resolved"];
