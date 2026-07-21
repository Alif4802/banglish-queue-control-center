import React, { useMemo } from "react";
import { DndContext, type DragEndEvent } from "@dnd-kit/core";
import { useAppStore } from "../../store/index";
import { KanbanColumn } from "./KanbanColumn";
import type { TicketStatus } from "../../types/ticket";

export const KanbanBoard: React.FC = () => {
  const byId = useAppStore((s) => s.byId);
  const statusIndex = useAppStore((s) => s.statusIndex);
  const moveTicket = useAppStore((s) => s.moveTicket);
  const recomputeMetrics = useAppStore((s) => s.recomputeMetrics);

  // Group tickets by status using memoized selectors
  const openTickets = useMemo(
    () => statusIndex.open.map((id) => byId[id]).filter(Boolean),
    [statusIndex.open, byId]
  );

  const investigatingTickets = useMemo(
    () => statusIndex.investigating.map((id) => byId[id]).filter(Boolean),
    [statusIndex.investigating, byId]
  );

  const resolvedTickets = useMemo(
    () => statusIndex.resolved.map((id) => byId[id]).filter(Boolean),
    [statusIndex.resolved, byId]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const ticketId = active.id as string;
    const toStatus = over.id as TicketStatus;

    // Call store action to move status Index
    moveTicket(ticketId, toStatus);

    // Recompute metrics on the updated ticket pool
    const updatedAllIds = useAppStore.getState().allIds;
    const updatedById = useAppStore.getState().byId;
    const tickets = updatedAllIds.map((id) => updatedById[id]).filter(Boolean);
    recomputeMetrics(tickets);
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex-1 flex gap-4 p-4 min-h-0 bg-canvas overflow-hidden">
        {/* Open Queue Column */}
        <KanbanColumn status="open" title="Open Queue" tickets={openTickets} />

        {/* Investigating Column */}
        <KanbanColumn
          status="investigating"
          title="Investigating"
          tickets={investigatingTickets}
        />

        {/* Resolved Column */}
        <KanbanColumn status="resolved" title="Resolved" tickets={resolvedTickets} />
      </div>
    </DndContext>
  );
};
export default KanbanBoard;
