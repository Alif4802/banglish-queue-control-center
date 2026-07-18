/**
 * Pure metric-calculation functions.
 *
 * Deliberately plain functions over plain arrays — no Zustand, no store
 * shape — so they're trivial to unit test and so `metricsSlice`'s
 * `recomputeMetrics` action stays a thin wrapper. These are NOT memoized
 * selectors themselves; they're the math that a memoized/throttled caller
 * invokes on a fixed interval (see product spec §3.3).
 */
import { TICKET_THEMES } from "@domain/ticket";
import type { Ticket, TicketTheme } from "@domain/ticket";

export interface ThemeBreakdownEntry {
  theme: TicketTheme;
  count: number;
}

export function computeQueueDepth(tickets: readonly Ticket[]): number {
  return tickets.filter((t) => t.status !== "resolved").length;
}

/** Average ms from creation to resolution, across resolved tickets only. Null if none resolved yet. */
export function computeAvgResolutionTimeMs(tickets: readonly Ticket[]): number | null {
  const resolved = tickets.filter(
    (t): t is Ticket & { resolvedAt: number } => t.status === "resolved" && t.resolvedAt != null,
  );
  if (resolved.length === 0) return null;

  const totalMs = resolved.reduce((sum, t) => sum + (t.resolvedAt - t.createdAt), 0);
  return Math.round(totalMs / resolved.length);
}

/** Count per theme, in the stable TICKET_THEMES order (so bar charts don't reorder on every update). */
export function computeThemeBreakdown(tickets: readonly Ticket[]): ThemeBreakdownEntry[] {
  const counts = new Map<TicketTheme, number>(TICKET_THEMES.map((theme) => [theme, 0]));

  for (const ticket of tickets) {
    counts.set(ticket.meta.theme, (counts.get(ticket.meta.theme) ?? 0) + 1);
  }

  return TICKET_THEMES.map((theme) => ({ theme, count: counts.get(theme) ?? 0 }));
}

/** 0–1 fraction of tickets the classifier couldn't confidently route. */
export function computeUnclassifiedRate(tickets: readonly Ticket[]): number {
  if (tickets.length === 0) return 0;
  const unclassifiedCount = tickets.filter((t) => t.meta.theme === "Unclassified").length;
  return Math.round((unclassifiedCount / tickets.length) * 100) / 100;
}

/** Tickets created within the trailing window (default 60s) — a cheap live throughput proxy. */
export function computeThroughputPerMinute(
  tickets: readonly Ticket[],
  windowMs = 60_000,
  now = Date.now(),
): number {
  const windowStart = now - windowMs;
  return tickets.filter((t) => t.createdAt >= windowStart).length;
}
