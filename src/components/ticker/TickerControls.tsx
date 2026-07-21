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
    <div className="bg-panel px-4 py-3 border-b border-border flex flex-col gap-3 shrink-0 text-xs text-ink select-none">
      {/* Top Row: Search, Toggle, Clear */}
      <div className="flex items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted">
            <Search className="h-3.5 w-3.5" />
          </span>
          <input
            type="text"
            placeholder="Search raw text or tokens..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full bg-canvas border border-border rounded pl-8 pr-7 py-1.5 text-xs text-ink placeholder-ink-muted focus:outline-none focus:border-accent transition-colors duration-150 font-mono"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors cursor-pointer p-0.5"
              title="Clear search query"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Play / Pause Toggle Button */}
        <button
          onClick={togglePause}
          className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border font-semibold tracking-wide cursor-pointer transition-all duration-200 shrink-0 ${
            isPaused
              ? "bg-accent/15 border-accent text-accent hover:bg-accent/25"
              : "bg-panel border-border text-ink-muted hover:text-ink hover:bg-panel-2"
          }`}
          title={isPaused ? "Resume Live Ingestion" : "Pause Live Ingestion"}
        >
          {isPaused ? (
            <>
              <Play className="h-3.5 w-3.5 fill-accent" />
              <span>PLAY</span>
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5 fill-ink-muted" />
              <span>PAUSE</span>
            </>
          )}
        </button>

        {/* Clear Logs Button */}
        <button
          onClick={clearLogs}
          className="flex items-center justify-center p-1.5 rounded border border-border text-ink-muted hover:text-alert hover:border-alert/50 hover:bg-alert/10 transition-all duration-150 cursor-pointer shrink-0"
          title="Clear Feed"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom Row: Theme Tags & Throughput */}
      <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
        {/* Theme Filtering Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {themes.map((theme) => {
            const isActive = selectedThemeFilter === theme;
            return (
              <button
                key={theme}
                onClick={() => setThemeFilter(theme)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-accent/20 border-accent/60 text-accent font-semibold"
                    : "bg-canvas border-border text-ink-muted hover:text-ink hover:bg-panel-2"
                }`}
              >
                {theme}
              </button>
            );
          })}
        </div>

        {/* Throughput Indicator */}
        <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted shrink-0 ml-auto">
          {/* logs/sec throughput */}
          <div className="flex items-center gap-1 text-accent">
            <Flame className="h-3 w-3 fill-accent" />
            <span className="font-bold text-ink tabular-nums">
              {stats.currentThroughputPerSec}
            </span>
            <span>logs/sec</span>
          </div>
          <span className="text-border">|</span>
          {/* total ingested */}
          <div>
            <span>Total: </span>
            <span className="font-bold text-ink tabular-nums">
              {stats.totalIngested}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
