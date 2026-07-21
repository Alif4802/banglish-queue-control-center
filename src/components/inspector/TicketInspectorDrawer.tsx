import React, { useMemo, useState } from "react";
import { X, MessageSquare, Smartphone, Mail, AlertTriangle, ArrowUpRight, CheckCircle2, Copy, Check } from "lucide-react";
import { useAppStore } from "../../store/index";
import { useQueueStore } from "../../store/useQueueStore";
import intentKeywords from "../../data/dictionaries/intent-keywords.json";
import type { Ticket, TicketStatus, TicketTheme } from "../../types/ticket";

const KEYWORDS = intentKeywords as Record<string, Record<string, number>>;

const THEME_COLORS: Record<TicketTheme, string> = {
  Refund: "text-accent border-accent/30 bg-accent/5",
  Delivery: "text-calm border-calm/30 bg-calm/5",
  Quality: "text-alert border-alert/30 bg-alert/5",
  Price: "text-ink border-ink/20 bg-ink/5",
  Unclassified: "text-ink-muted border-ink-muted/20 bg-ink-muted/5",
};

const ChannelIcon = ({ channel }: { channel: "chat" | "sms" | "email" }) => {
  switch (channel) {
    case "chat":
      return <MessageSquare className="h-4 w-4 text-calm" />;
    case "sms":
      return <Smartphone className="h-4 w-4 text-accent" />;
    case "email":
      return <Mail className="h-4 w-4 text-ink-muted" />;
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
    
    // Promote: Push into Kanban store as 'open' status
    const promotedTicket: Ticket = {
      ...ticket,
      status: "open",
      updatedAt: Date.now(),
    };
    
    addTicketsBatch([promotedTicket]);
    
    // Recalculate metrics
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
      {/* Backdrop Overlay */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-canvas/60 backdrop-blur-xs z-40 transition-opacity duration-200"
      />

      {/* Slide-over Drawer Container */}
      <div className="fixed inset-y-0 right-0 w-96 bg-panel border-l border-border shadow-2xl z-50 flex flex-col overflow-hidden text-xs text-ink select-none font-sans animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-border flex items-center justify-between shrink-0 bg-panel-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[9px] font-bold text-ink-muted uppercase tracking-widest">
              Ticket Inspector
            </span>
            <span className="font-mono text-xs font-bold truncate max-w-[200px]">
              #{ticket.id.slice(-10).toUpperCase()}
            </span>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded hover:bg-canvas border border-transparent hover:border-border text-ink-muted hover:text-ink transition-all duration-150 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* Core Stats Overview */}
          <div className="grid grid-cols-2 gap-px border border-border bg-border rounded overflow-hidden">
            <div className="bg-panel px-3 py-2 flex flex-col gap-0.5">
              <span className="text-[9px] uppercase tracking-wider text-ink-muted font-mono">Channel</span>
              <div className="flex items-center gap-1.5 font-bold uppercase mt-1">
                <ChannelIcon channel={ticket.channel} />
                <span>{ticket.channel}</span>
              </div>
            </div>
            <div className="bg-panel px-3 py-2 flex flex-col gap-0.5">
              <span className="text-[9px] uppercase tracking-wider text-ink-muted font-mono">Urgency</span>
              <span className={`font-bold uppercase mt-1 flex items-center gap-1.5 ${
                ticket.meta.urgency === "high"
                  ? "text-alert"
                  : ticket.meta.urgency === "medium"
                  ? "text-accent"
                  : "text-ink-muted"
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${
                  ticket.meta.urgency === "high"
                    ? "bg-alert"
                    : ticket.meta.urgency === "medium"
                    ? "bg-accent"
                    : "bg-ink-muted"
                }`} />
                {ticket.meta.urgency}
              </span>
            </div>
          </div>

          {/* Raw Log Message */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] uppercase tracking-wider text-ink-muted font-mono font-bold">
                Raw Message
              </span>
              <button
                onClick={handleCopyRaw}
                className="flex items-center gap-1 text-[9px] font-mono text-ink-muted hover:text-accent transition-colors cursor-pointer"
                title="Copy raw text"
              >
                {copied ? <Check className="h-3 w-3 text-calm" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <div className="bg-canvas border border-border rounded p-3 font-mono text-ink leading-relaxed break-words whitespace-pre-wrap select-text">
              {ticket.rawText}
            </div>
          </div>

        {/* Normalized Casing & Tokens */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[9px] uppercase tracking-wider text-ink-muted font-mono font-bold">
            Normalized String
          </span>
          <div className="bg-canvas border border-border rounded p-3 font-mono text-ink-muted leading-relaxed select-text">
            {ticket.normalizedText || "—"}
          </div>
        </div>

        {/* Explainable NLP Core */}
        <div className="flex flex-col gap-3 border border-border rounded bg-panel-2 p-4">
          <div className="flex items-center justify-between border-b border-border/40 pb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-ink">
              Explainable NLP Diagnostics
            </span>
            <span className={`px-2 py-0.5 rounded text-[8px] font-bold border ${THEME_COLORS[ticket.meta.theme]}`}>
              {ticket.meta.theme}
            </span>
          </div>

          {/* Winning Score and Confidence */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-mono text-[10px] text-ink-muted">
              <span>Confidence Index</span>
              <span className="font-bold text-ink">{Math.round(ticket.meta.confidence * 100)}%</span>
            </div>
            <div className="h-1.5 w-full bg-border rounded-full overflow-hidden">
              <div
                className={`h-full ${
                  ticket.meta.theme === "Unclassified" ? "bg-ink-muted/50" : "bg-accent"
                }`}
                style={{ width: `${ticket.meta.confidence * 100}%` }}
              />
            </div>
          </div>

          {/* Tokens & Weights */}
          <div className="flex flex-col gap-2 mt-1">
            <span className="text-[9px] font-mono uppercase tracking-wider text-ink-muted">
              Contributing Token Weights
            </span>
            {ticket.meta.theme === "Unclassified" ? (
              <div className="flex items-center gap-1.5 text-ink-muted italic py-1 text-[10px]">
                <AlertTriangle className="h-3.5 w-3.5 text-accent shrink-0" />
                <span>Low intent score (below threshold 2.0).</span>
              </div>
            ) : keywordWeights.length === 0 ? (
              <span className="text-ink-muted italic text-[10px]">No intent keywords matched.</span>
            ) : (
              <div className="flex flex-col gap-1.5">
                {keywordWeights.map(({ keyword, weight }) => (
                  <div
                    key={keyword}
                    className="flex items-center justify-between font-mono text-[10px] bg-canvas border border-border/30 rounded px-2.5 py-1"
                  >
                    <span className="text-ink font-semibold">{keyword}</span>
                    <span className="text-accent font-bold">+{weight.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Triage / Management Actions */}
        <div className="mt-auto pt-4 border-t border-border flex flex-col gap-3">
          <span className="text-[9px] uppercase tracking-wider text-ink-muted font-mono font-bold">
            Triage Control Actions
          </span>

          {isPromoted ? (
            /* Direct Kanban Status Controls */
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-ink-muted font-mono">Move Kanban Lane:</span>
              <div className="grid grid-cols-3 gap-2">
                {(["open", "investigating", "resolved"] as TicketStatus[]).map((status) => {
                  const isActive = ticket.status === status;
                  return (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      className={`py-1.5 border rounded font-mono text-[9px] font-bold uppercase transition-all duration-150 cursor-pointer ${
                        isActive
                          ? "bg-calm/10 border-calm text-calm"
                          : "border-border text-ink-muted hover:text-ink hover:bg-canvas"
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Promotion Button from Ticker Logs */
            <button
              onClick={handlePromote}
              className="w-full bg-accent hover:bg-accent/90 text-canvas font-bold py-2 rounded text-xs transition-colors duration-150 uppercase flex items-center justify-center gap-1.5 cursor-pointer shadow"
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Promote to active ticket</span>
            </button>
          )}
        </div>
      </div>

      {/* Drawer Footer Status */}
      {isPromoted && (
        <div className="px-5 py-3 border-t border-border bg-panel-2 flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-1.5 text-calm font-semibold text-[10px]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Triage Board Active</span>
          </div>
          <span className="font-mono text-[9px] text-ink-muted capitalize">
            Lane: {ticket.status}
          </span>
        </div>
      )}
    </div>
  </>
);
};
export default TicketInspectorDrawer;
