import { useState } from "react";
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Badge } from "@/components/ui/badge";
import { PipelineCard } from "@/components/admin/PipelineCard";
import { PIPELINE_STAGES, daysInStage, formatCompactMoney, isPipelineStage, type PipelineStage, type PipelineStageId } from "@/lib/pipeline-config";
import type { SellerLead } from "@/lib/seller-lead-admin";
import { cn } from "@/lib/utils";

export function PipelineBoard({ leads, onSelect, onMove, onDelete }: {
  leads: SellerLead[];
  onSelect: (lead: SellerLead) => void;
  onMove: (lead: SellerLead, stage: PipelineStageId) => Promise<void>;
  onDelete: (lead: SellerLead) => void;
}) {
  const [activeLead, setActiveLead] = useState<SellerLead | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function dragStart(event: DragStartEvent) {
    const lead = leads.find((item) => item.id === event.active.id);
    setActiveLead(lead ?? null);
  }

  function dragEnd(event: DragEndEvent) {
    setActiveLead(null);
    const lead = leads.find((item) => item.id === event.active.id);
    const destination = String(event.over?.id ?? "");
    if (!lead || !isPipelineStage(destination) || destination === lead.stage) return;
    void onMove(lead, destination);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={dragStart} onDragEnd={dragEnd} onDragCancel={() => setActiveLead(null)}>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage) => <PipelineColumn key={stage.id} stage={stage} leads={leads.filter((lead) => lead.stage === stage.id)} onSelect={onSelect} onMove={(lead, destination) => void onMove(lead, destination)} onDelete={onDelete} />)}
      </div>
      <DragOverlay>{activeLead ? <div className="w-72"><PipelineCard lead={activeLead} onSelect={() => undefined} onMove={() => undefined} onDelete={() => undefined} overlay /></div> : null}</DragOverlay>
    </DndContext>
  );
}

function PipelineColumn({ stage, leads, onSelect, onMove, onDelete }: {
  stage: PipelineStage;
  leads: SellerLead[];
  onSelect: (lead: SellerLead) => void;
  onMove: (lead: SellerLead, stage: PipelineStageId) => void;
  onDelete: (lead: SellerLead) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });
  const total = leads.reduce((sum, lead) => sum + (lead.asking_price ?? 0), 0);
  const overdue = stage.targetDays > 0 ? leads.filter((lead) => daysInStage(lead.stage_changed_at) > stage.targetDays).length : 0;
  const averageDays = leads.length ? Math.round(leads.reduce((sum, lead) => sum + daysInStage(lead.stage_changed_at), 0) / leads.length) : 0;
  const Icon = stage.icon;

  return (
    <section data-testid={`pipeline-column-${stage.id}`} ref={setNodeRef} className={cn("w-72 shrink-0 rounded-lg border bg-muted/40 p-3 transition", isOver && "border-2 border-red bg-red/10 shadow-xl ring-2 ring-red/30")}>
      <div className="flex items-center justify-between rounded-md border bg-card px-3 py-1.5 shadow-sm">
        <div className="flex items-center gap-2"><Icon className={cn("h-4 w-4", stage.iconColor)} /><h2 className="text-sm font-semibold">{stage.label}</h2></div>
        <Badge variant="secondary" className="tabular-nums">{leads.length}</Badge>
      </div>
      <div className="mt-2 flex items-center justify-between px-1 text-[10px] text-muted-foreground">
        <span className="font-mono tabular-nums">{formatCompactMoney(total)}</span>
        {overdue > 0 ? <span className="font-semibold text-red">{overdue} overdue</span> : stage.targetDays > 0 ? <span>avg {averageDays}d</span> : <span>&nbsp;</span>}
      </div>
      <div className="mt-3 space-y-3">
        {leads.map((lead) => <PipelineCard key={lead.id} lead={lead} onSelect={onSelect} onMove={onMove} onDelete={onDelete} />)}
        {leads.length === 0 && <div className="rounded-lg border border-dashed px-3 py-8 text-center text-xs text-muted-foreground">{isOver ? <span className="animate-pulse font-semibold text-red">Drop here</span> : "Drag a lead here"}</div>}
        {isOver && leads.length > 0 && <div className="animate-pulse rounded-lg border border-dashed border-red bg-red/5 px-3 py-5 text-center text-xs font-semibold text-red">Drop here</div>}
      </div>
    </section>
  );
}
