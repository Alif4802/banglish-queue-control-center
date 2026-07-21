import React from "react";
import { Sparkles, CheckCircle2 } from "lucide-react";

export function HeroBanner({ isCollapsed, onDismiss, onExpand }) {
  if (isCollapsed) {
    return (
      <div className="bg-panel-2 border-b border-border px-6 py-2 flex items-center justify-between text-xs font-mono text-ink select-none shrink-0 transition-all duration-200">
        <div className="flex items-center gap-2">
          <span>⚡ Real-Time Banglish Queue & Token Control Center.</span>
        </div>
        <button
          onClick={onExpand}
          className="text-accent hover:underline focus:outline-none cursor-pointer font-semibold ml-2"
        >
          [ Show Info ]
        </button>
      </div>
    );
  }

  return (
    <div className="bg-panel-2 border-b border-border px-6 py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 select-none shrink-0 transition-all duration-200">
      <div className="flex flex-col gap-2 max-w-4xl">
        {/* Title */}
        <h2 className="text-base font-bold text-ink uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          Banglish Queue Control Center
        </h2>

        {/* Subtitle / Description */}
        <p className="text-xs text-ink-muted leading-relaxed font-sans font-normal">
          Streamline customer queues, service tokens, and order dispatches in real-time. Built for Bangladeshi SMEs and F-Commerce teams to manage high-volume customer workflows without confusion.
        </p>

        {/* Feature Badges */}
        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono">
          <span className="px-2.5 py-1 rounded-full bg-calm/15 text-calm border border-calm/30 font-medium">
            🟢 Real-Time Queue Tracking
          </span>
          <span className="px-2.5 py-1 rounded-full bg-accent/15 text-accent border border-accent/30 font-medium">
            🔒 100% Client-Side & Private
          </span>
          <span className="px-2.5 py-1 rounded-full bg-panel border border-border text-ink-muted font-medium">
            ⚡ Offline-First PWA
          </span>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
        <button
          onClick={onDismiss}
          className="px-4 py-2 bg-accent text-canvas font-bold text-xs rounded hover:bg-accent/90 transition-all duration-150 shadow flex items-center gap-1.5 cursor-pointer uppercase tracking-wider"
          title="Dismiss intro banner and save preference"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Got It / Hide Intro</span>
        </button>
      </div>
    </div>
  );
}

export default HeroBanner;
