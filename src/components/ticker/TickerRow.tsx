import React from "react";
import { MessageSquare, Smartphone, Mail } from "lucide-react";
import type { Ticket, TicketTheme, TicketUrgency } from "../../types/ticket";
import { useAppStore } from "../../store/index";

interface TickerRowProps {
  ticket: Ticket;
  style?: React.CSSProperties;
}

const THEME_BADGE_STYLES: Record<TicketTheme, string> = {
  Refund: "bg-accent/15 text-accent border-accent/30",
  Delivery: "bg-calm/15 text-calm border-calm/30",
  Quality: "bg-alert/15 text-alert border-alert/30",
  Price: "bg-ink/10 text-ink border-ink/20",
  Unclassified: "bg-ink-muted/10 text-ink-muted border-ink-muted/20",
};

const URGENCY_DOT_STYLES: Record<TicketUrgency, string> = {
  low: "bg-ink-muted/40",
  medium: "bg-accent",
  high: "bg-alert animate-pulse",
};

function formatTimestamp(ms: number): string {
  const date = new Date(ms);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  const millis = String(date.getMilliseconds()).padStart(3, "0");
  return `${hours}:${minutes}:${seconds}.${millis}`;
}

const ChannelIcon = ({ channel }: { channel: "chat" | "sms" | "email" }) => {
  switch (channel) {
    case "chat":
      return (
        <span title="Live Chat">
          <MessageSquare className="h-3.5 w-3.5 text-calm" />
        </span>
      );
    case "sms":
      return (
        <span title="SMS">
          <Smartphone className="h-3.5 w-3.5 text-accent" />
        </span>
      );
    case "email":
      return (
        <span title="Email">
          <Mail className="h-3.5 w-3.5 text-ink-muted" />
        </span>
      );
  }
};



export const TickerRow: React.FC<TickerRowProps> = React.memo(({ ticket, style }) => {
  const theme = ticket.meta.theme;
  const urgency = ticket.meta.urgency;
  const confidence = ticket.meta.confidence;

  const selectTicket = useAppStore((s) => s.selectTicket);
  const addTicketsBatch = useAppStore((s) => s.addTicketsBatch);
  const recomputeMetrics = useAppStore((s) => s.recomputeMetrics);
  const isAlreadyPromoted = useAppStore((s) => !!s.byId[ticket.id]);

  const handleRowClick = () => {
    selectTicket(ticket.id);
  };

  const handlePromote = () => {
    const promotedTicket: Ticket = {
      ...ticket,
      status: "open",
      updatedAt: Date.now(),
    };
    addTicketsBatch([promotedTicket]);

    // Recalculate metrics on the updated ticket pool
    const allIds = useAppStore.getState().allIds;
    const byId = useAppStore.getState().byId;
    const tickets = allIds.map((id) => byId[id]).filter(Boolean);
    recomputeMetrics(tickets);
  };

  return (
    <div
      style={style}
      onClick={handleRowClick}
      className="group flex items-center gap-3 border-b border-border bg-panel px-4 py-2 hover:bg-panel-2 transition-colors duration-150 text-xs select-none cursor-pointer"
    >
      {/* Timestamp */}
      <span className="font-mono text-ink-muted tabular-nums shrink-0">
        {formatTimestamp(ticket.createdAt)}
      </span>

      {/* Channel Icon */}
      <span className="shrink-0 flex items-center justify-center w-5">
        <ChannelIcon channel={ticket.channel} />
      </span>

      {/* Urgency Indicator */}
      <span className="shrink-0 flex items-center justify-center">
        <span
          className={`h-2 w-2 rounded-full ${URGENCY_DOT_STYLES[urgency]}`}
          title={`Urgency: ${urgency}`}
        />
      </span>

      {/* Classification Tag */}
      <span className="shrink-0 w-24">
        <span
          className={`inline-block w-full text-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${THEME_BADGE_STYLES[theme]}`}
        >
          {theme}
        </span>
      </span>

      {/* Confidence Score Bar */}
      <div className="shrink-0 flex items-center gap-1.5 w-20">
        <span className="font-mono text-[10px] text-ink-muted w-7 text-right">
          {Math.round(confidence * 100)}%
        </span>
        <div className="h-1 w-10 bg-border rounded-full overflow-hidden shrink-0">
          <div
            className={`h-full ${
              theme === "Unclassified"
                ? "bg-ink-muted/50"
                : confidence >= 0.75
                ? "bg-calm"
                : "bg-accent"
            }`}
            style={{ width: `${confidence * 100}%` }}
          />
        </div>
      </div>

      {/* Raw Log Text */}
      <span
        className="font-mono text-ink text-left truncate flex-1 leading-none pr-2"
        title={ticket.rawText}
      >
        {ticket.rawText}
      </span>

      {/* Action / Triaged Status Button */}
      <div className="shrink-0 w-16 text-right flex items-center justify-end">
        {isAlreadyPromoted ? (
          <span className="text-[9px] text-calm font-bold font-mono uppercase tracking-wider">
            Triaged
          </span>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handlePromote();
            }}
            className="bg-accent text-canvas px-1.5 py-0.5 rounded text-[9px] font-bold uppercase transition-opacity duration-150 cursor-pointer opacity-0 group-hover:opacity-100 shrink-0"
          >
            Promote
          </button>
        )}
      </div>
    </div>
  );
});

TickerRow.displayName = "TickerRow";
