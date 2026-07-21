import React, { useMemo } from "react";
import { useAppStore } from "../../store/index";
import { useQueueStore } from "../../store/useQueueStore";
import { Flame, Clock, ShieldAlert, BarChart3 } from "lucide-react";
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

  // Calculate coordinates for the inline SVG Sparkline graph
  const sparklinePaths = useMemo(() => {
    if (throughputHistory.length === 0) return { lineD: "", areaD: "", lastPoint: null };

    const width = 300;
    const height = 60;
    const padding = 10;
    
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

    const areaD = points.length > 0
      ? `${lineD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`
      : "";

    const lastPoint = points.length > 0 ? points[points.length - 1] : null;

    return { lineD, areaD, lastPoint };
  }, [throughputHistory]);

  const totalTicketsCount = useAppStore((s) => s.allIds.length);

  return (
    <div className="flex flex-col flex-1 h-full w-full bg-canvas overflow-y-auto p-4 gap-4 text-ink select-none font-sans">
      
      {/* 2x2 Grid of Telemetry Tiles */}
      <div className="grid grid-cols-2 gap-3 shrink-0">
        {/* Queue Depth */}
        <div className="bg-panel border border-border rounded p-3 flex flex-col gap-1.5 hover:border-border/80 transition-colors">
          <div className="flex items-center gap-1.5 text-ink-muted">
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="text-[9px] uppercase tracking-wider font-mono">Queue Depth</span>
          </div>
          <span className="font-mono text-xl font-bold text-ink tabular-nums mt-0.5">
            {queueDepth}
          </span>
        </div>

        {/* Avg Resolution Time */}
        <div className="bg-panel border border-border rounded p-3 flex flex-col gap-1.5 hover:border-border/80 transition-colors">
          <div className="flex items-center gap-1.5 text-ink-muted">
            <Clock className="h-3.5 w-3.5" />
            <span className="text-[9px] uppercase tracking-wider font-mono">Avg Resolve</span>
          </div>
          <span className="font-mono text-xl font-bold text-ink tabular-nums mt-0.5">
            {formatResolutionTime(avgResolutionTimeMs)}
          </span>
        </div>

        {/* Ingestion Throughput */}
        <div className="bg-panel border border-border rounded p-3 flex flex-col gap-1.5 hover:border-accent/40 transition-colors">
          <div className="flex items-center gap-1.5 text-accent">
            <Flame className="h-3.5 w-3.5 fill-accent/20" />
            <span className="text-[9px] uppercase tracking-wider font-mono">Throughput</span>
          </div>
          <span className="font-mono text-xl font-bold text-accent tabular-nums mt-0.5">
            {stats.currentThroughputPerSec} <span className="text-[10px] text-ink-muted font-sans font-normal">/sec</span>
          </span>
        </div>

        {/* Unclassified Ratio */}
        <div className="bg-panel border border-border rounded p-3 flex flex-col gap-1.5 hover:border-alert/40 transition-colors">
          <div className="flex items-center gap-1.5 text-alert">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span className="text-[9px] uppercase tracking-wider font-mono">Unclassified</span>
          </div>
          <span className="font-mono text-xl font-bold text-ink tabular-nums mt-0.5">
            {Math.round(unclassifiedRate * 100)}%
          </span>
        </div>
      </div>

      {/* Throughput Sparkline Graphic */}
      <div className="bg-panel border border-border rounded p-4 flex flex-col gap-2 shrink-0">
        <div className="flex justify-between items-center text-[9px] font-mono text-ink-muted uppercase tracking-wider">
          <span>Rolling Ingestion Rate (60s)</span>
          <span className="text-accent font-bold">{Math.max(0, ...throughputHistory)} max</span>
        </div>

        <div className="relative h-[60px] bg-canvas border border-border/40 rounded overflow-hidden mt-1 select-none">
          <svg className="w-full h-full" viewBox="0 0 300 60" preserveAspectRatio="none">
            <defs>
              <linearGradient id="sparkline-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e0a03a" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#e0a03a" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {sparklinePaths.areaD && (
              <path d={sparklinePaths.areaD} fill="url(#sparkline-grad)" />
            )}
            {sparklinePaths.lineD && (
              <path
                d={sparklinePaths.lineD}
                fill="none"
                stroke="#e0a03a"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {sparklinePaths.lastPoint && (
              <circle
                cx={sparklinePaths.lastPoint.x}
                cy={sparklinePaths.lastPoint.y}
                r="3.5"
                fill="#e0a03a"
                className="animate-pulse"
              />
            )}
          </svg>
        </div>
      </div>

      {/* Dynamic Theme Breakdown Section */}
      <div className="bg-panel border border-border rounded p-4 flex flex-col gap-3 flex-1 min-h-[180px]">
        <div className="text-[9px] font-mono text-ink-muted uppercase tracking-wider border-b border-border pb-1.5">
          Triage Theme Breakdown ({totalTicketsCount} total)
        </div>

        {totalTicketsCount === 0 ? (
          <div className="flex-1 flex items-center justify-center text-ink-muted italic text-[10px]">
            No tickets triaged on board yet.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {themeBreakdown.map((entry) => {
              const percentage = totalTicketsCount > 0 ? (entry.count / totalTicketsCount) * 100 : 0;
              return (
                <div key={entry.theme} className="flex flex-col gap-1 text-[10px]">
                  <div className="flex justify-between items-center font-mono">
                    <span className={`font-semibold capitalize ${THEME_LABEL_COLOR[entry.theme]}`}>
                      {entry.theme}
                    </span>
                    <span className="text-ink-muted font-bold tabular-nums">
                      {entry.count} ({Math.round(percentage)}%)
                    </span>
                  </div>
                  <div className="h-2 w-full bg-canvas rounded overflow-hidden border border-border/20">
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
