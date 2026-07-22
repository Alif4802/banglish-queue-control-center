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

// Static color-coded left-border accents for high-density Command Center triage
const URGENCY_BORDER_ACCENT: Record<TicketUrgency, string> = {
  high: "border-l-alert",    // Crimson
  medium: "border-l-accent",  // Amber / Saffron
  low: "border-l-ink-muted",  // Slate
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
      className={`bg-panel-2 border border-l-2 p-2.5 select-none flex flex-col gap-1.5 transition-all duration-100 cursor-pointer font-mono ${
        URGENCY_BORDER_ACCENT[ticket.meta.urgency]
      } ${
        isDragging ? "opacity-30 border-accent scale-95" : ""
      } ${
        isSelected
          ? "border-accent bg-panel"
          : "border-border hover:border-ink-muted/50 hover:bg-panel"
      }`}
    >
      {/* Card Header (Drag handle is the top bar) */}
      <div
        {...listeners}
        {...attributes}
        className="drag-handle flex items-center justify-between gap-1.5 cursor-grab active:cursor-grabbing pb-1 border-b border-border/40 text-ink-muted group"
      >
        <div className="flex items-center gap-1 min-w-0">
          <GripVertical className="h-3 w-3 opacity-30 group-hover:opacity-100 transition-opacity shrink-0" />
          <span className="text-[9px] font-bold text-ink-muted truncate tracking-wider">
            #{ticket.id.slice(-6).toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[9px]">
          <ChannelIcon channel={ticket.channel} />
          <span className="flex items-center gap-0.5 text-ink-muted tabular-nums">
            <Clock className="h-2.5 w-2.5" />
            <span>{age}</span>
          </span>
        </div>
      </div>

      {/* Theme Badge & Confidence */}
      <div className="flex items-center justify-between gap-1.5">
        <span
          className={`px-1 py-0.2 text-[8px] font-bold border uppercase tracking-wider ${
            THEME_BADGE_STYLES[ticket.meta.theme]
          }`}
        >
          {ticket.meta.theme}
        </span>
        <span className="text-[9px] text-ink-muted font-bold tabular-nums">
          {Math.round(ticket.meta.confidence * 100)}% CONF
        </span>
      </div>

      {/* Raw message snippet */}
      <p className="text-[10px] text-ink line-clamp-2 leading-tight">
        {ticket.rawText}
      </p>
    </div>
  );
};
