import { useWorkerStream } from "./hooks/useWorkerStream";
import { TickerControls } from "./components/ticker/TickerControls";
import { LiveTicker } from "./components/ticker/LiveTicker";
import { Flame, Kanban, BarChart3 } from "lucide-react";

function App() {
  // Engage the background parser Web Worker log streaming engine!
  useWorkerStream();

  return (
    <div className="flex flex-col h-screen bg-canvas text-ink font-sans overflow-hidden">
      {/* Top Header Panel */}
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
        <div className="flex items-center gap-2 font-mono text-[10px] bg-canvas border border-border px-3 py-1.5 rounded">
          <span className="text-calm font-bold">● SYSTEM ONLINE</span>
          <span className="text-ink-muted">|</span>
          <span className="text-accent font-bold">WORKER ENGAGED</span>
        </div>
      </header>

      {/* Main 3-Pane CSS Grid Desktop Layout */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-[320px_1fr] lg:grid-cols-[380px_1fr_300px] overflow-hidden bg-canvas">
        
        {/* PANE 1: LIVE TICKER */}
        <section className="flex flex-col border-r border-border overflow-hidden h-full">
          <div className="bg-panel px-4 py-2 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <Flame className="h-3.5 w-3.5 text-accent fill-accent/20" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Live Log Ingestion Feed
            </h2>
          </div>
          {/* Controls Bar */}
          <TickerControls />
          {/* Virtual Ticker List */}
          <LiveTicker />
        </section>

        {/* PANE 2: KANBAN BOARD PLACEHOLDER */}
        <section className="flex flex-col border-r border-border overflow-hidden h-full">
          <div className="bg-panel px-4 py-2 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <Kanban className="h-3.5 w-3.5 text-calm" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Kanban Queue Control Board
            </h2>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-canvas">
            <div className="max-w-md bg-panel border border-border rounded-lg p-6 flex flex-col items-center gap-3">
              <div className="h-10 w-10 rounded bg-calm/10 flex items-center justify-center text-calm mb-2">
                <Kanban className="h-6 w-6" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Kanban Triage Columns Coming Next
              </h3>
              <p className="text-[11px] text-ink-muted leading-relaxed font-mono">
                Phase 3 will connect this workspace to the Zustand store, enabling
                operators to drag tickets across Open → Investigating → Resolved swimlanes
                with status synchronization.
              </p>
            </div>
          </div>
        </section>

        {/* PANE 3: ANALYTICS PANEL PLACEHOLDER */}
        <section className="hidden lg:flex flex-col overflow-hidden h-full">
          <div className="bg-panel px-4 py-2 border-b border-border flex items-center gap-1.5 shrink-0 select-none">
            <BarChart3 className="h-3.5 w-3.5 text-accent" />
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
              Metrics & Analytics
            </h2>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-canvas">
            <div className="bg-panel border border-border rounded-lg p-6 flex flex-col items-center gap-3 w-full max-w-[240px]">
              <div className="h-10 w-10 rounded bg-accent/10 flex items-center justify-center text-accent mb-2">
                <BarChart3 className="h-6 w-6" />
              </div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Analytics Module
              </h3>
              <p className="text-[11px] text-ink-muted leading-relaxed font-mono">
                Phase 6 will aggregate metrics (Queue Depth, SLA breaches, rolling unclassified logs rate) and render throughput charts.
              </p>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}

export default App;
