import React, { useState, useEffect } from "react";
import { useDraggable } from "@dnd-kit/core";
import { MessageSquare, Smartphone, Mail, Clock, GripVertical } from "lucide-react";
import { useAppStore } from "../../store/index";
import type { Ticket, TicketTheme, TicketUrgency } from "../../types/ticket";

interface TicketCardProps {
  ticket: Ticket;
}

const THEME_BADGE_STYLES: Record<TicketTheme, string> = {
  Refund: "bg-accent/15 text-accent border-accent/30",
  Delivery: "bg-calm/15 text-calm border-calm/30",
  Quality: "bg-alert/15 text-alert border-alert/30",
  Price: "bg-ink/10 text-ink border-ink/20",
  Unclassified: "bg-ink-muted/10 text-ink-muted border-ink-muted/20",
};

const URGENCY_DOT: Record<TicketUrgency, string> = {
  high: "bg-alert shadow-alert/50 animate-pulse",
  medium: "bg-accent",
  low: "bg-calm",
};

function getAgeString(createdMs: number): string {
  const diffSecs = Math.max(0, Math.floor((Date.now() - createdMs) / 1000));
  if (diffSecs < 60) return `${diffSecs}s ago`;
  const diffMins = Math.floor(diffSecs / 60);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  return `${diffHours}h ago`;
}

const ChannelIcon = ({ channel }: { channel: "chat" | "sms" | "email" }) => {
  switch (channel) {
    case "chat":
      return <MessageSquare className="h-3 w-3 text-calm" />;
    case "sms":
      return <Smartphone className="h-3 w-3 text-accent" />;
    case "email":
      return <Mail className="h-3 w-3 text-ink-muted" />;
  }
};

export const TicketCard: React.FC<TicketCardProps> = ({ ticket }) => {
  const selectTicket = useAppStore((s) => s.selectTicket);
  const selectedTicketId = useAppStore((s) => s.selectedTicketId);

  const [age, setAge] = useState(() => getAgeString(ticket.createdAt));

  // Keep ticket age updated live on screen
  useEffect(() => {
    const timer = setInterval(() => {
      setAge(getAgeString(ticket.createdAt));
    }, 5000);
    return () => clearInterval(timer);
  }, [ticket.createdAt]);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 50,
      }
    : undefined;

  const isSelected = selectedTicketId === ticket.id;

  const handleCardClick = (e: React.MouseEvent) => {
    // If user is clicking/dragging the handle, do not select
    if ((e.target as HTMLElement).closest(".drag-handle")) {
      return;
    }
    selectTicket(ticket.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={handleCardClick}
      className={`bg-panel-2 border rounded p-3 select-none flex flex-col gap-2 transition-all duration-150 cursor-pointer shadow-xs ${
        isDragging ? "opacity-40 border-accent scale-95 shadow-lg" : ""
      } ${
        isSelected
          ? "border-accent ring-1 ring-accent/60 bg-panel-2"
          : "border-border hover:border-ink-muted/40 hover:bg-panel"
      }`}
    >
      {/* Card Header (Drag handle is the whole top area) */}
      <div
        {...listeners}
        {...attributes}
        className="drag-handle flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing pb-1 border-b border-border/30 text-ink-muted hover:text-ink transition-colors"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripVertical className="h-3 w-3 text-ink-muted/50 shrink-0" />
          <span className="font-mono text-[9px] font-bold text-ink-muted truncate tracking-wider">
            #{ticket.id.slice(-6).toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`h-1.5 w-1.5 rounded-full ${URGENCY_DOT[ticket.meta.urgency]}`}
            title={`Urgency: ${ticket.meta.urgency}`}
          />
          <ChannelIcon channel={ticket.channel} />
          <span className="flex items-center gap-0.5 text-[9px] text-ink-muted font-mono">
            <Clock className="h-2.5 w-2.5" />
            <span className="tabular-nums">{age}</span>
          </span>
        </div>
      </div>

      {/* Theme Badge & Confidence */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`px-1.5 py-0.5 rounded text-[8px] font-bold border uppercase tracking-wider ${
            THEME_BADGE_STYLES[ticket.meta.theme]
          }`}
        >
          {ticket.meta.theme}
        </span>
        <span className="font-mono text-[9px] text-ink-muted font-bold">
          {Math.round(ticket.meta.confidence * 100)}% conf
        </span>
      </div>

      {/* Raw message snippet */}
      <p className="font-mono text-[10px] text-ink line-clamp-2 leading-normal">
        {ticket.rawText}
      </p>
    </div>
  );
};
