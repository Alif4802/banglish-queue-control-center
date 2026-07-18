import { useEffect, useMemo, useRef } from "react";
import { useAppStore } from "@store/index";
import { parseBatch } from "@engine/parser/pipeline";
import corpusData from "@data/mock-logs/banglish-corpus.json";
import type { TicketChannel, TicketTheme, TicketUrgency } from "@domain/ticket";

/**
 * TEMPORARY verification screen for Steps 1-2 of the build order
 * (parser engine + store). This is NOT the final Kanban dashboard from the
 * product spec — that's Step 3, and needs the live ticker, drag-and-drop
 * Kanban board, and analytics panel built out with virtualization. This
 * screen exists so the repo has a working, honest `npm run dev` right now
 * instead of the Vite template placeholder, and so you can see the parser
 * + store actually agreeing with each other on real Banglish input.
 */

const corpus = corpusData as { rawText: string; channel: TicketChannel }[];

const THEME_BADGE_STYLES: Record<TicketTheme, string> = {
  Refund: "bg-accent/15 text-accent border-accent/40",
  Delivery: "bg-calm/15 text-calm border-calm/40",
  Quality: "bg-alert/15 text-alert border-alert/40",
  Price: "bg-ink/10 text-ink border-ink/30",
  Unclassified: "bg-ink-muted/10 text-ink-muted border-ink-muted/30",
};

const THEME_BAR_COLOR: Record<TicketTheme, string> = {
  Refund: "bg-accent",
  Delivery: "bg-calm",
  Quality: "bg-alert",
  Price: "bg-ink",
  Unclassified: "bg-ink-muted",
};

const URGENCY_DOT_STYLES: Record<TicketUrgency, string> = {
  low: "bg-ink-muted",
  medium: "bg-accent",
  high: "bg-alert",
};

function App() {
  const hasSeeded = useRef(false);

  const byId = useAppStore((s) => s.byId);
  const allIds = useAppStore((s) => s.allIds);
  const addTicketsBatch = useAppStore((s) => s.addTicketsBatch);
  const recomputeMetrics = useAppStore((s) => s.recomputeMetrics);
  const queueDepth = useAppStore((s) => s.queueDepth);
  const themeBreakdown = useAppStore((s) => s.themeBreakdown);
  const unclassifiedRate = useAppStore((s) => s.unclassifiedRate);

  useEffect(() => {
    if (hasSeeded.current) return;
    hasSeeded.current = true;

    const now = Date.now();
    const seeded = corpus.map((entry, i) => ({
      id: `seed-${i}`,
      rawText: entry.rawText,
      channel: entry.channel,
      emittedAt: now - (corpus.length - i) * 1000,
    }));

    const tickets = parseBatch(seeded);
    addTicketsBatch(tickets);
    recomputeMetrics(tickets);
  }, [addTicketsBatch, recomputeMetrics]);

  const tickets = useMemo(() => allIds.map((id) => byId[id]), [allIds, byId]);
  const maxThemeCount = Math.max(1, ...themeBreakdown.map((t) => t.count));

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-lg font-semibold tracking-tight">
          Banglish Customer Support Queue Control Center
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Engine + store verification screen — build order steps 1–2 complete.
          Live ticker, Kanban board, and analytics panel are next.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
        <Stat label="Queue depth" value={queueDepth} />
        <Stat label="Parsed this batch" value={tickets.length} />
        <Stat label="Unclassified rate" value={`${Math.round(unclassifiedRate * 100)}%`} />
        <Stat label="Themes tracked" value={themeBreakdown.length} />
      </section>

      <section className="border-b border-border px-6 py-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Theme breakdown
        </h2>
        <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-sm bg-panel">
          {themeBreakdown.map((entry) => (
            <div
              key={entry.theme}
              className={`h-full ${THEME_BAR_COLOR[entry.theme]}`}
              style={{ width: `${Math.max(2, (entry.count / maxThemeCount) * 24)}%` }}
              title={`${entry.theme}: ${entry.count}`}
            />
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          {themeBreakdown.map((entry) => (
            <span key={entry.theme}>
              {entry.theme}: <span className="font-mono text-ink">{entry.count}</span>
            </span>
          ))}
        </div>
      </section>

      <section className="px-6 py-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Parsed tickets ({tickets.length})
        </h2>
        <div className="overflow-hidden rounded border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-panel text-left text-xs uppercase tracking-wide text-ink-muted">
                <th className="px-3 py-2 font-medium">Raw text</th>
                <th className="px-3 py-2 font-medium">Theme</th>
                <th className="px-3 py-2 font-medium">Confidence</th>
                <th className="px-3 py-2 font-medium">Urgency</th>
                <th className="px-3 py-2 font-medium">Matched tokens</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="border-t border-border">
                  <td
                    className="max-w-xs truncate px-3 py-2 font-mono text-xs text-ink-muted"
                    title={ticket.rawText}
                  >
                    {ticket.rawText}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-xs ${THEME_BADGE_STYLES[ticket.meta.theme]}`}
                    >
                      {ticket.meta.theme}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {Math.round(ticket.meta.confidence * 100)}%
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${URGENCY_DOT_STYLES[ticket.meta.urgency]}`}
                      />
                      {ticket.meta.urgency}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-ink-muted">
                    {ticket.meta.matchedKeywords.join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-canvas px-6 py-4">
      <div className="text-xs uppercase tracking-wide text-ink-muted">{label}</div>
      <div className="mt-1 font-mono text-2xl text-ink">{value}</div>
    </div>
  );
}

export default App;
