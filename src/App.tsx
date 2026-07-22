import { useState } from "react";
import { useWorkerStream } from "./hooks/useWorkerStream";
import { Header } from "./components/layout/Header";
import { HeroBanner } from "./components/layout/HeroBanner";
import { TickerControls } from "./components/ticker/TickerControls";
import { LiveTicker } from "./components/ticker/LiveTicker";
import { KanbanBoard } from "./components/kanban/KanbanBoard";
import { MetricsPanel } from "./components/analytics/MetricsPanel";
import { TicketInspectorDrawer } from "./components/inspector/TicketInspectorDrawer";
import { Flame, Kanban, BarChart3 } from "lucide-react";

function App() {
  // Engage background parser Web Worker log streaming engine
  useWorkerStream();

  // Track hero banner collapse state with localStorage persistence
  const [isHeroCollapsed, setIsHeroCollapsed] = useState(
    () => localStorage.getItem("queue_hero_collapsed") === "true"
  );

  const handleToggleHero = () => {
    setIsHeroCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("queue_hero_collapsed", String(next));
      return next;
    });
  };

  const handleDismissHero = () => {
    setIsHeroCollapsed(true);
    localStorage.setItem("queue_hero_collapsed", "true");
  };

  const handleExpandHero = () => {
    setIsHeroCollapsed(false);
    localStorage.setItem("queue_hero_collapsed", "false");
  };

  return (
    <div className="flex flex-col h-screen bg-canvas text-ink font-mono overflow-hidden">
      {/* Slim Command Header Strip */}
      <Header
        isHeroCollapsed={isHeroCollapsed}
        onToggleHero={handleToggleHero}
      />

      {/* Low-Profile Workflow Banner (returns null when collapsed) */}
      <HeroBanner
        isCollapsed={isHeroCollapsed}
        onDismiss={handleDismissHero}
        onExpand={handleExpandHero}
      />

      {/* Main 3-Pane High-Density Grid Desktop Layout */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-[340px_1fr] lg:grid-cols-[380px_1fr_300px] overflow-hidden bg-canvas">
        
        {/* PANE 1: LIVE TICKER */}
        <section className="flex flex-col border-r border-border overflow-hidden h-full">
          <div className="bg-panel px-3 py-1.5 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <Flame className="h-3.5 w-3.5 text-accent" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              INGESTION FEED
            </h2>
          </div>
          {/* Controls Bar */}
          <TickerControls />
          {/* Virtual Ticker List */}
          <LiveTicker />
        </section>

        {/* PANE 2: KANBAN BOARD */}
        <section className="flex flex-col border-r border-border overflow-hidden h-full">
          <div className="bg-panel px-3 py-1.5 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <Kanban className="h-3.5 w-3.5 text-calm" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              KANBAN TRIAGE BOARD
            </h2>
          </div>
          <KanbanBoard />
        </section>

        {/* PANE 3: ANALYTICS PANEL */}
        <section className="hidden lg:flex flex-col overflow-hidden h-full">
          <div className="bg-panel px-3 py-1.5 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <BarChart3 className="h-3.5 w-3.5 text-accent" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              TELEMETRY & METRICS
            </h2>
          </div>
          <MetricsPanel />
        </section>

      </main>

      {/* Explainable Context Inspector Drawer */}
      <TicketInspectorDrawer />
    </div>
  );
}

export default App;
