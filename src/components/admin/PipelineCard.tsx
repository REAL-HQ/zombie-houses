import { Bath, BedDouble, ChevronLeft, ChevronRight, Clock, Mail, MessageCircle, MoreHorizontal, NotebookPen, Phone } from "lucide-react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PIPELINE_STAGES, TIMELINE_LABELS, daysInStage, formatMoney, getPipelineStage, type PipelineStageId } from "@/lib/pipeline-config";
import type { SellerLead } from "@/lib/seller-lead-admin";
import { displayPhone, phoneHref } from "@/lib/phone";
import { ScoreBadge } from "@/components/admin/crm/CrmWidgets";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function PipelineCard({ lead, onSelect, onMove, onDelete, overlay = false }: {
  lead: SellerLead;
  onSelect: (lead: SellerLead) => void;
  onMove: (lead: SellerLead, stage: PipelineStageId) => void;
  onDelete: (lead: SellerLead) => void;
  overlay?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id, data: { lead } });
  const stage = getPipelineStage(lead.stage);
  const stageIndex = PIPELINE_STAGES.findIndex((item) => item.id === lead.stage);
  const days = daysInStage(lead.stage_changed_at);
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      data-testid={`pipeline-card-${lead.id}`}
      className={cn(
        "relative cursor-pointer overflow-hidden rounded-lg border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
        isDragging && "opacity-30",
        overlay && "rotate-3 scale-105 opacity-90",
      )}
      onClick={() => onSelect(lead)}
    >
      <div className={cn("absolute inset-y-0 left-0 w-[3px]", stage.accent)} />
      <div className="p-4 pl-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge className="border-transparent bg-emerald-100 text-[9px] text-emerald-700">{lead.property_type || "Property"}</Badge>
            {lead.status === "partial" && <Badge variant="outline" className="border-amber-200 text-[9px] text-amber-700">Partial</Badge>}
            {lead.is_test && <Badge variant="outline" className="text-[9px] text-muted-foreground">TEST</Badge>}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span className={cn("rounded-full bg-muted px-2 py-1 text-[9px] font-semibold tabular-nums", stage.targetDays > 0 && days > stage.targetDays && "animate-pulse bg-red/10 text-red", days === 2 && "bg-amber-100 text-amber-700")}>{days === 0 ? "Today" : `${days}D`}</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Lead actions" onClick={(event) => event.stopPropagation()}><MoreHorizontal /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                <DropdownMenuItem onSelect={() => onSelect(lead)}>View details</DropdownMenuItem>
                <DropdownMenuSub><DropdownMenuSubTrigger>Move to…</DropdownMenuSubTrigger><DropdownMenuSubContent>{PIPELINE_STAGES.filter((item) => item.id !== lead.stage).map((item) => <DropdownMenuItem key={item.id} onSelect={() => onMove(lead, item.id)}>{item.label}</DropdownMenuItem>)}</DropdownMenuSubContent></DropdownMenuSub>
                <DropdownMenuSeparator /><DropdownMenuItem className="text-red" onSelect={() => onDelete(lead)}>Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <div className="mt-3"><ScoreBadge lead={lead}/></div>
        <h3 className="mt-3 font-semibold leading-5">{lead.address_line1 || lead.address}</h3>
        <div className="mt-3" onClick={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()}><Select value={lead.stage} onValueChange={v=>{const next=PIPELINE_STAGES.find(s=>s.id===v);if(next)onMove(lead,next.id);}}><SelectTrigger aria-label="Change Lead Stage" className="h-8 text-xs"><SelectValue/></SelectTrigger><SelectContent>{PIPELINE_STAGES.map(s=><SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent></Select></div>
        <p className="mt-1 text-xs text-muted-foreground">{[lead.city, lead.state, lead.postcode].filter(Boolean).join(", ") || "Address not confirmed"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{lead.bedrooms ?? "—"}</span>
          <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{lead.bathrooms ?? "—"}</span>
          {lead.timeline && <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[10px]"><Clock className="h-3 w-3" />{TIMELINE_LABELS[lead.timeline] ?? lead.timeline}</span>}
        </div>
        <div className="mt-3"><p className="font-bold tabular-nums text-emerald-700">{formatMoney(lead.asking_price)}</p><p className="mt-0.5 text-xs tabular-nums text-muted-foreground">Cash: {formatMoney(lead.best_cash_price)}</p></div>
        <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-3">
          <div className="flex items-center gap-0.5">
            <Button asChild variant="ghost" size="icon" className="h-7 w-7" title={`Call ${displayPhone(lead.phone)}`}><a href={phoneHref(lead.phone)} onClick={(event) => event.stopPropagation()}><Phone /></a></Button>
            <Button asChild={lead.sms_opt_in} variant="ghost" size="icon" className="h-7 w-7" disabled={!lead.sms_opt_in} title={lead.sms_opt_in ? "Text seller" : "No SMS consent"}>{lead.sms_opt_in ? <a href={`sms:${lead.phone}`} onClick={(event) => event.stopPropagation()}><MessageCircle /></a> : <MessageCircle />}</Button>
            <Button asChild variant="ghost" size="icon" className="h-7 w-7" title="Email seller"><a href={`mailto:${lead.email}`} onClick={(event) => event.stopPropagation()}><Mail /></a></Button>
            <Button variant="ghost" size="icon" className={cn("h-7 w-7", lead.owner_notes && "text-red")} title={lead.owner_notes || "No notes"} onClick={(event) => { event.stopPropagation(); onSelect(lead); }}><NotebookPen /></Button>
          </div>
          <div className="flex gap-0.5">
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Move to previous stage" disabled={stageIndex <= 0} onClick={(event) => { event.stopPropagation(); const previous = PIPELINE_STAGES[stageIndex - 1]; if (previous) onMove(lead, previous.id); }}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Move to next stage" disabled={stageIndex >= PIPELINE_STAGES.length - 1} onClick={(event) => { event.stopPropagation(); const next = PIPELINE_STAGES[stageIndex + 1]; if (next) onMove(lead, next.id); }}><ChevronRight /></Button>
          </div>
        </div>
      </div>
    </article>
  );
}
