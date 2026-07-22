import React from "react";
import { Terminal, Activity, Cpu, HelpCircle } from "lucide-react";

export function Header({ isHeroCollapsed, onToggleHero }) {
  return (
    <header className="border-b border-border bg-panel px-4 py-2 flex items-center justify-between shrink-0 select-none font-mono text-xs">
      {/* Brand & System Title */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-ink">
          <Terminal className="h-4 w-4 text-accent shrink-0" />
          <span className="font-bold uppercase tracking-widest text-xs text-ink">
            BANGLISH QUEUE CONTROL CENTER
          </span>
        </div>
        <span className="text-border">|</span>
        <span className="text-[10px] text-accent font-bold uppercase tracking-widest bg-accent/10 border border-accent/30 px-1.5 py-0.2">
          COMMAND TERMINAL V1.0
        </span>
      </div>

      {/* High-Contrast System Status Readouts */}
      <div className="flex items-center gap-2 text-[10px]">
        {/* Worker Status Badge */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 border border-calm/40 bg-calm/10 text-calm font-bold">
          <Cpu className="h-3 w-3" />
          <span>WORKER: ONLINE</span>
        </div>

        {/* Stream Engine Status */}
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 border border-accent/40 bg-accent/10 text-accent font-bold">
          <Activity className="h-3 w-3" />
          <span>BUFFER: 500-CAP</span>
        </div>

        {/* Info Toggle */}
        <button
          onClick={onToggleHero}
          className={`flex items-center gap-1 px-2 py-0.5 border transition-colors cursor-pointer font-bold ${
            !isHeroCollapsed
              ? "bg-accent text-canvas border-accent"
              : "bg-canvas border-border text-ink-muted hover:text-ink hover:border-ink-muted"
          }`}
          title={isHeroCollapsed ? "Show Info Banner" : "Hide Info Banner"}
        >
          <HelpCircle className="h-3 w-3" />
          <span>{isHeroCollapsed ? "INFO" : "HIDE INFO"}</span>
        </button>
      </div>
    </header>
  );
}

export default Header;
