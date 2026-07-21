import React from "react";
import { Info } from "lucide-react";

export function Header({ isHeroCollapsed, onToggleHero }) {
  return (
    <header className="border-b border-border bg-panel px-6 py-4 flex items-center justify-between shrink-0 select-none">
      <div>
        <h1 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
          Banglish Support Queue Control Center
        </h1>
        <p className="text-[10px] text-ink-muted mt-0.5 font-mono">
          OPERATOR DASHBOARD · ACTIVE STREAM ENGINE V1.0
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Info / Overview Toggle Button */}
        <button
          onClick={onToggleHero}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono border transition-all duration-150 cursor-pointer ${
            !isHeroCollapsed
              ? "bg-accent/20 border-accent/60 text-accent font-semibold"
              : "bg-canvas border-border text-ink-muted hover:text-ink hover:bg-panel-2"
          }`}
          title={isHeroCollapsed ? "Show Hero Overview Banner" : "Hide Hero Overview Banner"}
        >
          <Info className="h-3.5 w-3.5" />
          <span>{isHeroCollapsed ? "Info / Overview" : "Hide Info"}</span>
        </button>

        {/* System Status Indicators */}
        <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] bg-canvas border border-border px-3 py-1.5 rounded">
          <span className="text-calm font-bold">● SYSTEM ONLINE</span>
          <span className="text-ink-muted">|</span>
          <span className="text-accent font-bold">WORKER ENGAGED</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
