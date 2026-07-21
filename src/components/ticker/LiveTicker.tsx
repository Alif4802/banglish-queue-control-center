import React, { useRef, useEffect, useMemo } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useQueueStore } from "../../store/useQueueStore";
import { TickerRow } from "./TickerRow";

export const LiveTicker: React.FC = () => {
  const parentRef = useRef<HTMLDivElement>(null);
  
  const logs = useQueueStore((s) => s.logs);
  const isPaused = useQueueStore((s) => s.isPaused);
  const isHovered = useQueueStore((s) => s.isHovered);
  const selectedThemeFilter = useQueueStore((s) => s.selectedThemeFilter);
  const searchQuery = useQueueStore((s) => s.searchQuery);
  const setHovered = useQueueStore((s) => s.setHovered);

  // Apply search query and theme filters to local list representation
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // 1. Theme Filter
      if (selectedThemeFilter !== "all" && log.meta.theme !== selectedThemeFilter) {
        return false;
      }
      // 2. Search Text & Canonical Tokens Filter
      if (searchQuery.trim().length > 0) {
        const query = searchQuery.toLowerCase().trim();
        const matchRaw = log.rawText.toLowerCase().includes(query);
        const matchToken = log.meta.canonicalTokens.some((t) =>
          t.toLowerCase().includes(query)
        );
        if (!matchRaw && !matchToken) {
          return false;
        }
      }
      return true;
    });
  }, [logs, selectedThemeFilter, searchQuery]);

  // Virtualizer instance
  const rowVirtualizer = useVirtualizer({
    count: filteredLogs.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 33, // Fixed uniform height for O(1) virtual math
    overscan: 12,
  });

  // Auto-scroll to latest log if stream is active (not hovered or manually paused)
  useEffect(() => {
    const isStreamingActive = !isPaused && !isHovered;
    if (isStreamingActive && filteredLogs.length > 0) {
      rowVirtualizer.scrollToIndex(filteredLogs.length - 1, {
        align: "end",
        behavior: "auto",
      });
    }
  }, [filteredLogs.length, isPaused, isHovered, rowVirtualizer]);

  return (
    <div className="relative flex flex-col flex-1 h-full w-full overflow-hidden bg-canvas">
      {/* List Scrolling Area */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto overscroll-contain"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-ink-muted gap-2 px-4 py-8">
            <span className="font-mono text-center">No logs matching filters.</span>
          </div>
        ) : (
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const ticket = filteredLogs[virtualRow.index];
              // Safety fallback
              if (!ticket) return null;
              
              return (
                <TickerRow
                  key={ticket.id}
                  ticket={ticket}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Status Warning for Operators */}
      {(isPaused || isHovered) && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-accent/90 border border-accent text-canvas font-bold px-3 py-1 rounded shadow-md text-[10px] tracking-wider z-10 uppercase flex items-center gap-1.5 animate-pulse select-none">
          <span className="h-1.5 w-1.5 rounded-full bg-canvas animate-ping" />
          <span>{isPaused ? "Ingestion Paused" : "Hover Freeze Active"}</span>
        </div>
      )}
    </div>
  );
};
export default LiveTicker;
