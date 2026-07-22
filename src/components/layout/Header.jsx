import React from "react";
import { Terminal, Activity, Cpu, HelpCircle } from "lucide-react";

export function Header({ isHeroCollapsed, onToggleHero }) {
  return (
    <header className="border-b border-border bg-panel px-4 py-2.5 flex items-center justify-between shrink-0 select-none font-mono text-xs">
      {/* Brand & System Title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-ink">
          <Terminal className="h-4 w-4 text-accent shrink-0" />
          <span className="font-bold uppercase tracking-wider text-xs">
            BANGLISH QUEUE CONTROL CENTER
          </span>
        </div>
        <span className="text-border">|</span>
        <span className="text-[10px] text-ink-muted uppercase tracking-widest hidden md:inline">
          COMMAND CENTER V1.0
        </span>
      </div>

      {/* System Telemetry Badges */}
      <div className="flex items-center gap-3">
        {/* Worker Status */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded border border-border bg-canvas text-[10px]">
          <Cpu className="h-3 w-3 text-calm" />
          <span className="text-ink-muted">WORKER:</span>
          <span className="text-calm font-bold">ONLINE</span>
        </div>

        {/* Buffer Status */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded border border-border bg-canvas text-[10px]">
          <Activity className="h-3 w-3 text-accent" />
          <span className="text-ink-muted">BUFFER:</span>
          <span className="text-accent font-bold">FRAME-SYNCED</span>
        </div>

        {/* Hero Info Toggle Button */}
        <button
          onClick={onToggleHero}
          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border transition-colors cursor-pointer ${
            !isHeroCollapsed
              ? "bg-accent/15 border-accent text-accent font-bold"
              : "bg-canvas border-border text-ink-muted hover:text-ink"
          }`}
          title={isHeroCollapsed ? "Show Workflow Info" : "Hide Workflow Info"}
        >
          <HelpCircle className="h-3 w-3" />
          <span>{isHeroCollapsed ? "INFO" : "HIDE INFO"}</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
