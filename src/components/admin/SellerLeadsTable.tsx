import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LeadStatusBadges } from "@/components/admin/LeadStatusBadges";
import { displayPhone, phoneHref } from "@/lib/phone";
import { formatEt, relativeTime, type SellerLead } from "@/lib/seller-lead-admin";
import { formatMoney, getPipelineStage, TIMELINE_LABELS } from "@/lib/pipeline-config";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type LeadSort = "received" | "asking";

export function SellerLeadsTable({ leads, onSelect }: { leads: SellerLead[]; onSelect: (lead: SellerLead) => void }) {
  const [sort, setSort] = useState<LeadSort>("received");
  const [direction, setDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const sorted = useMemo(() => [...leads].sort((a, b) => {
    const difference = sort === "received" ? Date.parse(a.created_at) - Date.parse(b.created_at) : (a.asking_price ?? -1) - (b.asking_price ?? -1);
    return direction === "asc" ? difference : -difference;
  }), [leads, sort, direction]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / 25));
  const safePage = Math.min(page, pageCount);
  const visible = sorted.slice((safePage - 1) * 25, safePage * 25);

  function changeSort(next: LeadSort) {
    if (sort === next) setDirection((value) => value === "asc" ? "desc" : "asc");
    else { setSort(next); setDirection("desc"); }
    setPage(1);
  }

  return (
    <Card className="overflow-hidden rounded-2xl border-black/5 p-0 shadow-sm">
      <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
        <h2 className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><Users className="h-4 w-4" /> Leads</h2>
        <span className="text-xs tabular-nums text-muted-foreground">{leads.length} Rows</span>
      </div>
      <Table>
        <TableHeader className="bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
          <TableRow>
            <TableHead><SortButton label="Received" active={sort === "received"} direction={direction} onClick={() => changeSort("received")} /></TableHead>
            <TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Address</TableHead><TableHead>Timeline</TableHead><TableHead>Status</TableHead><TableHead>Stage</TableHead><TableHead>SMS</TableHead>
            <TableHead className="text-right"><SortButton label="Asking $" active={sort === "asking"} direction={direction} onClick={() => changeSort("asking")} /></TableHead><TableHead className="text-right">Best Cash $</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((lead) => (
            <TableRow key={lead.id} className="cursor-pointer border-t hover:bg-muted/30" onClick={() => onSelect(lead)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSelect(lead); }}>
              <TableCell className="whitespace-nowrap" title={formatEt(lead.created_at)}><span>{relativeTime(lead.created_at)}</span><span className="mt-1 block text-[10px] text-muted-foreground">{formatEt(lead.created_at)}</span></TableCell>
              <TableCell><span className="font-medium">{lead.first_name} {lead.last_name}</span>{lead.is_test && <span className="ml-2 rounded border px-1 py-0.5 text-[9px] text-muted-foreground">TEST</span>}</TableCell>
              <TableCell><a href={phoneHref(lead.phone)} className="whitespace-nowrap text-red hover:underline" onClick={(event) => event.stopPropagation()}>{displayPhone(lead.phone)}</a></TableCell>
              <TableCell className="min-w-52"><span className="block max-w-64 truncate font-medium" title={lead.address}>{lead.address_line1 || lead.address}</span><span className="text-xs text-muted-foreground">{[lead.city, lead.state].filter(Boolean).join(", ") || "—"}</span></TableCell>
              <TableCell className="whitespace-nowrap">{lead.timeline ? TIMELINE_LABELS[lead.timeline] ?? lead.timeline : "—"}</TableCell>
              <TableCell><LeadStatusBadges lead={lead} showStage={false} showTest={false} /></TableCell>
              <TableCell><Badge variant="outline" className={cn("text-[10px]", getPipelineStage(lead.stage).tint, getPipelineStage(lead.stage).color)}>{getPipelineStage(lead.stage).label}</Badge></TableCell>
              <TableCell>{lead.sms_opt_in ? <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-emerald-700"><Check className="h-4 w-4" /> Opted in</span> : <span className="text-muted-foreground">—</span>}</TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatMoney(lead.asking_price)}</TableCell><TableCell className="text-right tabular-nums text-muted-foreground">{formatMoney(lead.best_cash_price)}</TableCell>
            </TableRow>
          ))}
          {visible.length === 0 && <TableRow><TableCell colSpan={10} className="py-16 text-center text-sm text-muted-foreground">No seller leads match these filters.</TableCell></TableRow>}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between border-t border-black/5 px-5 py-3 text-xs text-muted-foreground">
        <span className="tabular-nums">Page {safePage} of {pageCount}</span>
        <div className="flex gap-1"><Button variant="outline" size="icon" className="h-8 w-8" aria-label="Previous page" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}><ChevronLeft /></Button><Button variant="outline" size="icon" className="h-8 w-8" aria-label="Next page" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)}><ChevronRight /></Button></div>
      </div>
    </Card>
  );
}

function SortButton({ label, active, direction, onClick }: { label: string; active: boolean; direction: "asc" | "desc"; onClick: () => void }) {
  const Icon = !active ? ArrowUpDown : direction === "asc" ? ArrowUp : ArrowDown;
  return <button className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-foreground" onClick={onClick}>{label}<Icon className="h-3 w-3" /></button>;
}
