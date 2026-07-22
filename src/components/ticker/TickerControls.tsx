import React from "react";
import { Play, Pause, Search, Trash2, Flame, X } from "lucide-react";
import { useQueueStore } from "../../store/useQueueStore";
import { TICKET_THEMES } from "../../types/ticket";
import type { TicketTheme } from "../../types/ticket";

export const TickerControls: React.FC = () => {
  const isPaused = useQueueStore((s) => s.isPaused);
  const selectedThemeFilter = useQueueStore((s) => s.selectedThemeFilter);
  const searchQuery = useQueueStore((s) => s.searchQuery);
  const stats = useQueueStore((s) => s.stats);

  const togglePause = useQueueStore((s) => s.togglePause);
  const setThemeFilter = useQueueStore((s) => s.setThemeFilter);
  const setSearchQuery = useQueueStore((s) => s.setSearchQuery);
  const clearLogs = useQueueStore((s) => s.clearLogs);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const themes: (TicketTheme | "all")[] = ["all", ...TICKET_THEMES];

  return (
    <div className="bg-panel px-3 py-2 border-b border-border flex flex-col gap-2 shrink-0 font-mono text-xs text-ink select-none">
      {/* Top Bar: Compact Search & Ingestion Controls */}
      <div className="flex items-center gap-2">
        {/* Integrated Sharp Search */}
        <div className="relative flex-1">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted">
            <Search className="h-3.5 w-3.5" />
          </span>
          <input
            type="text"
            placeholder="FILTER FEED LOGS / TOKENS..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full bg-canvas border border-border pl-8 pr-7 py-1 text-[11px] text-ink placeholder-ink-muted/60 focus:outline-none focus:border-accent font-mono uppercase tracking-wide"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer p-0.5"
              title="Reset search"
            >
              <X className="h-3 w-3 text-accent" />
            </button>
          )}
        </div>

        {/* Stream Toggle */}
        <button
          onClick={togglePause}
          className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold border transition-colors cursor-pointer shrink-0 uppercase tracking-wider ${
            isPaused
              ? "bg-accent text-canvas border-accent"
              : "bg-canvas border-border text-ink-muted hover:text-ink hover:border-ink-muted"
          }`}
          title={isPaused ? "Resume ingestion stream" : "Pause ingestion stream"}
        >
          {isPaused ? <Play className="h-3 w-3 fill-canvas" /> : <Pause className="h-3 w-3" />}
          <span>{isPaused ? "RESUME" : "PAUSE"}</span>
        </button>

        {/* Clear Logs */}
        <button
          onClick={clearLogs}
          className="p-1 border border-border bg-canvas text-ink-muted hover:text-alert hover:border-alert/50 transition-colors cursor-pointer shrink-0"
          title="Clear ingestion ticker"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom Bar: Flat Minimal Category Chips & Throughput Stats */}
      <div className="flex items-center justify-between gap-2 text-[10px]">
        {/* Category Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {themes.map((theme) => {
            const isActive = selectedThemeFilter === theme;
            return (
              <button
                key={theme}
                onClick={() => setThemeFilter(theme)}
                className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-accent/15 border-accent text-accent"
                    : "bg-canvas border-border/80 text-ink-muted hover:text-ink hover:border-border"
                }`}
              >
                {theme}
              </button>
            );
          })}
        </div>

        {/* Real-time Throughput Readout */}
        <div className="flex items-center gap-2 text-[10px] text-ink-muted shrink-0 font-mono">
          <div className="flex items-center gap-1 text-accent">
            <Flame className="h-3 w-3" />
            <span className="font-bold text-ink tabular-nums">
              {stats.currentThroughputPerSec}
            </span>
            <span>TPS</span>
          </div>
          <span className="text-border">|</span>
          <span className="tabular-nums">
            <span className="text-ink-muted">LOGS:</span>{" "}
            <span className="text-ink font-bold">{stats.totalIngested}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default TickerControls;
