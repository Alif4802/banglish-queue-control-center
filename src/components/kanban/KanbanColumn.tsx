import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { TicketCard } from "./TicketCard";
import { Inbox } from "lucide-react";
import type { Ticket, TicketStatus } from "../../types/ticket";

interface KanbanColumnProps {
  status: TicketStatus;
  title: string;
  tickets: Ticket[];
}

const COLUMN_COLORS: Record<TicketStatus, string> = {
  open: "border-b-accent text-accent",
  investigating: "border-b-calm text-calm",
  resolved: "border-b-ink-muted text-ink-muted",
};

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ status, title, tickets }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const borderClass = COLUMN_COLORS[status];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-panel border border-border overflow-hidden font-mono select-none">
      {/* Column Header */}
      <div className={`px-3 py-2 border-b border-b-2 bg-panel-2 flex items-center justify-between shrink-0 ${borderClass}`}>
        <span className="text-[10px] font-bold uppercase tracking-widest text-ink">
          {title}
        </span>
        <span className="text-[10px] font-bold bg-canvas border border-border px-1.5 py-0.2 text-ink tabular-nums">
          {tickets.length}
        </span>
      </div>

      {/* Cards Dropzone Container */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-2 flex flex-col gap-2 transition-colors duration-100 ${
          isOver ? "bg-accent/5 border-2 border-dashed border-accent/60" : ""
        }`}
      >
        {tickets.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-border/40 p-4 text-ink-muted/50 gap-1.5 min-h-[120px]">
            <Inbox className="h-4 w-4 text-ink-muted/30" />
            <span className="text-[9px] uppercase tracking-wider text-center">
              EMPTY DROPZONE
            </span>
          </div>
        ) : (
          tickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} />)
        )}
      </div>
    </div>
  );
};
