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
  open: "border-accent/30 text-accent bg-accent/5",
  investigating: "border-calm/30 text-calm bg-calm/5",
  resolved: "border-ink-muted/30 text-ink-muted bg-ink-muted/5",
};

export const KanbanColumn: React.FC<KanbanColumnProps> = ({ status, title, tickets }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  const borderClass = COLUMN_COLORS[status];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-panel border border-border rounded overflow-hidden">
      {/* Column Header */}
      <div className={`px-4 py-2.5 border-b border-border flex items-center justify-between shrink-0 select-none ${borderClass}`}>
        <span className="text-[10px] font-bold uppercase tracking-widest">
          {title}
        </span>
        <span className="font-mono text-[10px] font-bold bg-canvas border border-border px-1.5 py-0.5 rounded text-ink tabular-nums">
          {tickets.length}
        </span>
      </div>

      {/* Cards Dropzone Container */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-3 flex flex-col gap-3 transition-colors duration-150 ${
          isOver ? "bg-accent/5 border-2 border-dashed border-accent/40" : ""
        }`}
      >
        {tickets.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-border/30 rounded-lg p-6 text-ink-muted/60 select-none gap-1.5 transition-colors min-h-[140px]">
            <Inbox className="h-4 w-4 text-ink-muted/40" />
            <span className="font-mono text-[9px] uppercase tracking-wider text-center">
              Drop tickets here or promote from ticker
            </span>
          </div>
        ) : (
          tickets.map((ticket) => <TicketCard key={ticket.id} ticket={ticket} />)
        )}
      </div>
    </div>
  );
};
