import React, { useMemo, useState } from "react";
import { X, MessageSquare, Smartphone, Mail, AlertTriangle, ArrowUpRight, CheckCircle2, Copy, Check } from "lucide-react";
import { useAppStore } from "../../store/index";
import { useQueueStore } from "../../store/useQueueStore";
import intentKeywords from "../../data/dictionaries/intent-keywords.json";
import type { Ticket, TicketStatus, TicketTheme } from "../../types/ticket";

const KEYWORDS = intentKeywords as Record<string, Record<string, number>>;

const THEME_COLORS: Record<TicketTheme, string> = {
  Refund: "text-accent border-accent/40 bg-accent/10",
  Delivery: "text-calm border-calm/40 bg-calm/10",
  Quality: "text-alert border-alert/40 bg-alert/10",
  Price: "text-ink border-ink/30 bg-ink/5",
  Unclassified: "text-ink-muted border-ink-muted/30 bg-ink-muted/5",
};

const ChannelIcon = ({ channel }: { channel: "chat" | "sms" | "email" }) => {
  switch (channel) {
    case "chat":
      return <MessageSquare className="h-3.5 w-3.5 text-calm" />;
    case "sms":
      return <Smartphone className="h-3.5 w-3.5 text-accent" />;
    case "email":
      return <Mail className="h-3.5 w-3.5 text-ink-muted" />;
  }
};

export const TicketInspectorDrawer: React.FC = () => {
  const selectedTicketId = useAppStore((s) => s.selectedTicketId);
  const selectTicket = useAppStore((s) => s.selectTicket);
  const [copied, setCopied] = useState(false);
  
  // Kanban board accessors
  const byId = useAppStore((s) => s.byId);
  const moveTicket = useAppStore((s) => s.moveTicket);
  const addTicketsBatch = useAppStore((s) => s.addTicketsBatch);
  const recomputeMetrics = useAppStore((s) => s.recomputeMetrics);

  // Live ticker logs accessors
  const tickerLogs = useQueueStore((s) => s.logs);

  // Attempt to resolve ticket details from either the Kanban board or the Ticker feed
  const ticket = useMemo(() => {
    if (!selectedTicketId) return null;
    return byId[selectedTicketId] || tickerLogs.find((l) => l.id === selectedTicketId) || null;
  }, [selectedTicketId, byId, tickerLogs]);

  // Check if this ticket is already in the Kanban board
  const isPromoted = useMemo(() => {
    if (!ticket) return false;
    return !!byId[ticket.id];
  }, [ticket, byId]);

  const handleClose = () => {
    selectTicket(null);
  };

  const handleCopyRaw = () => {
    if (!ticket) return;
    navigator.clipboard.writeText(ticket.rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStatusChange = (newStatus: TicketStatus) => {
    if (!ticket) return;
    moveTicket(ticket.id, newStatus);
    
    // Recalculate store metrics
    const allIds = useAppStore.getState().allIds;
    const currentById = useAppStore.getState().byId;
    const tickets = allIds.map((id) => currentById[id]).filter(Boolean);
    recomputeMetrics(tickets);
  };

  const handlePromote = () => {
    if (!ticket) return;
    
    const promotedTicket: Ticket = {
      ...ticket,
      status: "open",
      updatedAt: Date.now(),
    };
    
    addTicketsBatch([promotedTicket]);
    
    const allIds = useAppStore.getState().allIds;
    const currentById = useAppStore.getState().byId;
    const tickets = allIds.map((id) => currentById[id]).filter(Boolean);
    recomputeMetrics(tickets);
  };

  // Memoized hook to look up keyword NLP weights
  const keywordWeights = useMemo(() => {
    if (!ticket || ticket.meta.theme === "Unclassified") return [];
    
    const theme = ticket.meta.theme;
    return ticket.meta.matchedKeywords.map((kw) => {
      const weight = KEYWORDS[theme]?.[kw] ?? 0;
      return { keyword: kw, weight };
    }).sort((a, b) => b.weight - a.weight);
  }, [ticket]);

  if (!selectedTicketId || !ticket) return null;

  return (
    <>
      {/* Flat Backdrop Overlay */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-black/50 z-40"
      />

      {/* Slide-over Context Inspector Container */}
      <div className="fixed inset-y-0 right-0 w-96 bg-panel border-l border-border shadow-2xl z-50 flex flex-col overflow-hidden text-xs text-ink select-none font-mono">
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0 bg-panel-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] font-bold text-ink-muted uppercase tracking-widest">
              TICKET CONTEXT INSPECTOR
            </span>
            <span className="text-xs font-bold text-ink">
              #{ticket.id.slice(-10).toUpperCase()}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="p-1 border border-border bg-canvas hover:bg-panel-2 text-ink-muted hover:text-ink cursor-pointer"
            title="Close inspector (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {/* Key-Value Telemetry Overview */}
          <div className="grid grid-cols-2 gap-2 border border-border bg-canvas p-2.5 text-[10px]">
            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] uppercase text-ink-muted">CHANNEL:</span>
              <div className="flex items-center gap-1 font-bold text-ink uppercase">
                <ChannelIcon channel={ticket.channel} />
                <span>{ticket.channel}</span>
              </div>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-[9px] uppercase text-ink-muted">URGENCY:</span>
              <span className={`font-bold uppercase ${
                ticket.meta.urgency === "high"
                  ? "text-alert"
                  : ticket.meta.urgency === "medium"
                  ? "text-accent"
                  : "text-ink-muted"
              }`}>
                {ticket.meta.urgency}
              </span>
            </div>
          </div>

          {/* Raw Log Message & Copy Action */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[9px] uppercase text-ink-muted">
              <span className="font-bold">RAW BANGLISH MESSAGE:</span>
              <button
                onClick={handleCopyRaw}
                className="flex items-center gap-1 text-ink-muted hover:text-accent cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-calm" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "COPIED" : "COPY TEXT"}</span>
              </button>
            </div>
            <div className="bg-canvas border border-border p-2.5 text-ink leading-relaxed break-words whitespace-pre-wrap select-text text-[11px]">
              {ticket.rawText}
            </div>
          </div>

          {/* Normalized Casing & Phonetic Tokens */}
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold uppercase text-ink-muted">
              NORMALIZED PHONETIC STRING:
            </span>
            <div className="bg-canvas border border-border p-2.5 text-ink-muted select-text text-[11px]">
              {ticket.normalizedText || "—"}
            </div>
          </div>

          {/* Explainable NLP Diagnostic Breakdown */}
          <div className="flex flex-col gap-2.5 border border-border bg-panel-2 p-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-1.5">
              <span className="text-[10px] font-bold uppercase text-ink">
                NLP CLASSIFICATION BREAKDOWN
              </span>
              <span className={`px-1.5 py-0.2 text-[8px] font-bold border ${THEME_COLORS[ticket.meta.theme]}`}>
                {ticket.meta.theme}
              </span>
            </div>

            {/* Score & Confidence Bar */}
            <div className="flex flex-col gap-1 text-[10px]">
              <div className="flex justify-between text-ink-muted">
                <span>CONFIDENCE INDEX:</span>
                <span className="font-bold text-ink tabular-nums">{Math.round(ticket.meta.confidence * 100)}%</span>
              </div>
              <div className="h-1.5 w-full bg-canvas border border-border overflow-hidden">
                <div
                  className={`h-full ${
                    ticket.meta.theme === "Unclassified" ? "bg-ink-muted/50" : "bg-accent"
                  }`}
                  style={{ width: `${ticket.meta.confidence * 100}%` }}
                />
              </div>
            </div>

            {/* Keyword Token Weight Table */}
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-[9px] uppercase text-ink-muted">
                CONTRIBUTING TOKEN WEIGHTS:
              </span>
              {ticket.meta.theme === "Unclassified" ? (
                <div className="flex items-center gap-1.5 text-ink-muted italic py-1 text-[10px]">
                  <AlertTriangle className="h-3.5 w-3.5 text-accent shrink-0" />
                  <span>Intent score below classification threshold (2.0).</span>
                </div>
              ) : keywordWeights.length === 0 ? (
                <span className="text-ink-muted italic text-[10px]">No intent keywords matched.</span>
              ) : (
                <div className="flex flex-col gap-1">
                  {keywordWeights.map(({ keyword, weight }) => (
                    <div
                      key={keyword}
                      className="flex items-center justify-between text-[10px] bg-canvas border border-border px-2 py-0.5"
                    >
                      <span className="text-ink font-bold">{keyword}</span>
                      <span className="text-accent font-bold tabular-nums">+{weight.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Triage Shortcut Actions */}
          <div className="mt-auto pt-3 border-t border-border flex flex-col gap-2">
            <span className="text-[9px] uppercase font-bold text-ink-muted">
              TRIAGE ACTION SHORTCUTS:
            </span>

            {isPromoted ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-[9px] text-ink-muted">MOVE KANBAN LANE:</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["open", "investigating", "resolved"] as TicketStatus[]).map((status) => {
                    const isActive = ticket.status === status;
                    return (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(status)}
                        className={`py-1 border font-bold text-[9px] uppercase cursor-pointer ${
                          isActive
                            ? "bg-accent text-canvas border-accent"
                            : "bg-canvas border-border text-ink-muted hover:text-ink"
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <button
                onClick={handlePromote}
                className="w-full bg-accent hover:bg-accent/90 text-canvas font-bold py-1.5 text-xs uppercase flex items-center justify-center gap-1 cursor-pointer tracking-wider"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>PROMOTE TO ACTIVE TRIAGE BOARD</span>
              </button>
            )}
          </div>
        </div>

        {/* Drawer Footer Status */}
        {isPromoted && (
          <div className="px-4 py-2 border-t border-border bg-panel-2 flex items-center justify-between shrink-0 select-none text-[10px]">
            <div className="flex items-center gap-1 text-calm font-bold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>ACTIVE IN TRIAGE BOARD</span>
            </div>
            <span className="text-ink-muted uppercase">
              LANE: {ticket.status}
            </span>
          </div>
        )}
      </div>
    </>
  );
};

export default TicketInspectorDrawer;
