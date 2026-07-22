import React, { useMemo } from "react";
import { useAppStore } from "../../store/index";
import { useQueueStore } from "../../store/useQueueStore";
import { Flame, Clock, ShieldAlert, BarChart3, Cpu } from "lucide-react";
import type { TicketTheme } from "../../types/ticket";

const THEME_BAR_COLOR: Record<TicketTheme, string> = {
  Refund: "bg-accent",
  Delivery: "bg-calm",
  Quality: "bg-alert",
  Price: "bg-ink",
  Unclassified: "bg-ink-muted",
};

const THEME_LABEL_COLOR: Record<TicketTheme, string> = {
  Refund: "text-accent",
  Delivery: "text-calm",
  Quality: "text-alert",
  Price: "text-ink",
  Unclassified: "text-ink-muted",
};

function formatResolutionTime(ms: number | null): string {
  if (ms === null) return "—";
  const totalSecs = Math.round(ms / 1000);
  if (totalSecs < 60) return `${totalSecs}s`;
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}m ${secs}s`;
}

export const MetricsPanel: React.FC = () => {
  // Global Kanban metrics
  const queueDepth = useAppStore((s) => s.queueDepth);
  const avgResolutionTimeMs = useAppStore((s) => s.avgResolutionTimeMs);
  const unclassifiedRate = useAppStore((s) => s.unclassifiedRate);
  const themeBreakdown = useAppStore((s) => s.themeBreakdown);

  // Live stream logs metrics
  const stats = useQueueStore((s) => s.stats);
  const throughputHistory = useQueueStore((s) => s.throughputHistory);

  // Calculate coordinates for the inline SVG Sparkline graph (crisp line, zero gradient glow)
  const sparklinePaths = useMemo(() => {
    if (throughputHistory.length === 0) return { lineD: "", lastPoint: null };

    const width = 300;
    const height = 50;
    const padding = 6;
    
    const maxVal = Math.max(5, ...throughputHistory);
    const points = throughputHistory.map((val, index) => {
      const x = (index / (throughputHistory.length - 1 || 1)) * width;
      const y = height - padding - (val / maxVal) * (height - 2 * padding);
      return { x, y };
    });

    const lineD = points.reduce(
      (acc, p, index) => (index === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`),
      ""
    );

    const lastPoint = points.length > 0 ? points[points.length - 1] : null;

    return { lineD, lastPoint };
  }, [throughputHistory]);

  const totalTicketsCount = useAppStore((s) => s.allIds.length);

  return (
    <div className="flex flex-col flex-1 h-full w-full bg-canvas overflow-y-auto p-3 gap-3 text-ink select-none font-mono text-xs">
      
      {/* 2x2 Grid of High-Density Telemetry Blocks */}
      <div className="grid grid-cols-2 gap-2 shrink-0">
        {/* Queue Depth */}
        <div className="bg-panel border border-border p-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1 text-ink-muted">
            <BarChart3 className="h-3 w-3" />
            <span className="text-[9px] uppercase tracking-wider">QUEUE DEPTH</span>
          </div>
          <span className="text-lg font-bold text-ink tabular-nums">
            {queueDepth}
          </span>
        </div>

        {/* Avg Resolution Time */}
        <div className="bg-panel border border-border p-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1 text-ink-muted">
            <Clock className="h-3 w-3" />
            <span className="text-[9px] uppercase tracking-wider">AVG RESOLVE</span>
          </div>
          <span className="text-lg font-bold text-ink tabular-nums">
            {formatResolutionTime(avgResolutionTimeMs)}
          </span>
        </div>

        {/* Ingestion Throughput */}
        <div className="bg-panel border border-border p-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1 text-accent">
            <Flame className="h-3 w-3" />
            <span className="text-[9px] uppercase tracking-wider">THROUGHPUT</span>
          </div>
          <span className="text-lg font-bold text-accent tabular-nums">
            {stats.currentThroughputPerSec} <span className="text-[9px] text-ink-muted font-normal">TPS</span>
          </span>
        </div>

        {/* Worker Latency / Unclassified */}
        <div className="bg-panel border border-border p-2.5 flex flex-col gap-1">
          <div className="flex items-center gap-1 text-alert">
            <ShieldAlert className="h-3 w-3" />
            <span className="text-[9px] uppercase tracking-wider">UNCLASSIFIED</span>
          </div>
          <span className="text-lg font-bold text-ink tabular-nums">
            {Math.round(unclassifiedRate * 100)}%
          </span>
        </div>
      </div>

      {/* Precision Sparkline Vector (Crisp Vector Line, Zero Glow) */}
      <div className="bg-panel border border-border p-3 flex flex-col gap-1.5 shrink-0">
        <div className="flex justify-between items-center text-[9px] text-ink-muted uppercase tracking-wider">
          <span>ROLLING THROUGHPUT (60S)</span>
          <span className="text-accent font-bold tabular-nums">{Math.max(0, ...throughputHistory)} MAX</span>
        </div>

        <div className="relative h-[50px] bg-canvas border border-border/60 overflow-hidden mt-0.5 select-none">
          <svg className="w-full h-full" viewBox="0 0 300 50" preserveAspectRatio="none">
            {sparklinePaths.lineD && (
              <path
                d={sparklinePaths.lineD}
                fill="none"
                stroke="#e0a03a"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            )}
            {/* Crisp Static Highlight Marker at End Point */}
            {sparklinePaths.lastPoint && (
              <rect
                x={sparklinePaths.lastPoint.x - 2}
                y={sparklinePaths.lastPoint.y - 2}
                width="4"
                height="4"
                fill="#e0a03a"
              />
            )}
          </svg>
        </div>

        <div className="flex items-center justify-between text-[9px] text-ink-muted/80 pt-0.5">
          <span className="flex items-center gap-1">
            <Cpu className="h-3 w-3 text-calm" />
            <span>PARSE LATENCY: &lt;1MS</span>
          </span>
          <span>SLIDING WINDOW</span>
        </div>
      </div>

      {/* Flat Theme Breakdown Section */}
      <div className="bg-panel border border-border p-3 flex flex-col gap-2.5 flex-1 min-h-[160px]">
        <div className="text-[9px] text-ink-muted uppercase tracking-wider border-b border-border pb-1">
          TRIAGE THEME BREAKDOWN ({totalTicketsCount} TOTAL)
        </div>

        {totalTicketsCount === 0 ? (
          <div className="flex-1 flex items-center justify-center text-ink-muted text-[10px]">
            NO TRIAGED TICKETS ON BOARD
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {themeBreakdown.map((entry) => {
              const percentage = totalTicketsCount > 0 ? (entry.count / totalTicketsCount) * 100 : 0;
              return (
                <div key={entry.theme} className="flex flex-col gap-1 text-[10px]">
                  <div className="flex justify-between items-center">
                    <span className={`font-bold uppercase ${THEME_LABEL_COLOR[entry.theme]}`}>
                      {entry.theme}
                    </span>
                    <span className="text-ink-muted font-bold tabular-nums">
                      {entry.count} ({Math.round(percentage)}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-canvas overflow-hidden border border-border/40">
                    <div
                      className={`h-full ${THEME_BAR_COLOR[entry.theme]}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
export default MetricsPanel;
