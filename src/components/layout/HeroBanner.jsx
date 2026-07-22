import React from "react";
import { Info, X } from "lucide-react";

export function HeroBanner({ isCollapsed, onDismiss }) {
  if (isCollapsed) {
    return null; // Zero vertical space wasted when collapsed!
  }

  return (
    <div className="bg-panel border-b border-border px-4 py-3 flex items-center justify-between gap-4 font-mono text-xs text-ink select-none shrink-0">
      <div className="flex items-start gap-3 max-w-4xl">
        <Info className="h-4 w-4 text-accent shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-ink">
              BANGLISH REAL-TIME TRIAGE ENGINE
            </span>
            <span className="text-[10px] px-1.5 py-0.2 rounded border border-border text-ink-muted">
              CLIENT-SIDE WORKER
            </span>
          </div>
          <p className="text-[11px] text-ink-muted font-sans font-normal leading-normal">
            Phonetic NLP parsing offloaded to Web Workers. Route incoming Banglish logs through Open → Investigating → Resolved swimlanes with zero UI thread thrashing.
          </p>
        </div>
      </div>

      <button
        onClick={onDismiss}
        className="flex items-center gap-1 px-2.5 py-1 rounded border border-border bg-canvas hover:bg-panel-2 text-ink-muted hover:text-ink text-[10px] font-mono font-bold transition-colors cursor-pointer shrink-0"
      >
        <X className="h-3 w-3" />
        <span>DISMISS</span>
      </button>
    </div>
  );
}

export default HeroBanner;
