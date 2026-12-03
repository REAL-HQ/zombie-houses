import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BadgeDollarSign, FileText, Handshake, Kanban, List, Search, Users } from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/PageHeader";
import { KpiCard } from "@/components/admin/KpiCard";
import { PipelineBoard } from "@/components/admin/PipelineBoard";
import { LeadDetailSheet } from "@/components/admin/LeadDetailSheet";
import { SellerLeadsTable } from "@/components/admin/SellerLeadsTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useSellerLeads } from "@/hooks/use-seller-leads";
import { DEFAULT_LEAD_FILTERS, filterSellerLeads, type SellerLead } from "@/lib/seller-lead-admin";
import { formatCompactMoney, type PipelineStageId } from "@/lib/pipeline-config";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/pipeline")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Pipeline | Zombie Houses Back Office" },
      { name: "description", content: "Track and manage seller leads through your acquisition process." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Pipeline | Zombie Houses Back Office" },
      { property: "og:description", content: "Internal seller acquisition pipeline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PipelinePage,
});

function PipelinePage() {
  const { leads, loading, error, updateStage, updateNotes, deleteLead } = useSellerLeads();
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "complete" | "partial">("all");
  const [showTest, setShowTest] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<SellerLead | null>(null);
  const filtered = useMemo(() => filterSellerLeads(leads, { ...DEFAULT_LEAD_FILTERS, search, status, showTest }), [leads, search, status, showTest]);
  const selected = selectedId ? leads.find((lead) => lead.id === selectedId) ?? null : null;

  async function moveLead(lead: SellerLead, stage: PipelineStageId) {
    try {
      await updateStage(lead.id, stage);
      toast.success(`Moved to ${stage === "closed" ? "Purchased" : stage.replaceAll("_", " ")}`);
      if (stage === "closed") void confetti({ particleCount: 90, spread: 65, origin: { y: 0.7 }, colors: ["#d91e3c", "#16a34a", "#f59e0b"] });
    } catch {
      // The shared store rolls back and displays the specific error.
    }
  }

  const groups = {
    leads: filtered.filter((lead) => ["new", "contacted", "appointment"].includes(lead.stage)),
    offers: filtered.filter((lead) => ["offer_made", "follow_up", "negotiating"].includes(lead.stage)),
    contracts: filtered.filter((lead) => lead.stage === "under_contract"),
    purchased: filtered.filter((lead) => lead.stage === "closed"),
  };
  const sum = (items: SellerLead[]) => items.reduce((total, lead) => total + (lead.asking_price ?? 0), 0);

  return (
    <div className="max-w-[1900px]">
      <PageHeader title="Pipeline" description="Track and manage seller leads through your acquisition process" />
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative max-w-xs flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="bg-card pl-9" placeholder="Search by address, contact, or city..." value={search} onChange={(event) => setSearch(event.target.value)} /></div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border bg-muted/30 p-1">
            <Button variant="ghost" size="sm" className={cn(view === "kanban" && "bg-card shadow-sm")} onClick={() => setView("kanban")}><Kanban /> Kanban</Button>
            <Button variant="ghost" size="sm" className={cn(view === "list" && "bg-card shadow-sm")} onClick={() => setView("list")}><List /> List</Button>
          </div>
          <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}><SelectTrigger aria-label="Completion status" className="w-32 bg-card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="partial">Partial</SelectItem><SelectItem value="complete">Complete</SelectItem><SelectItem value="all">All</SelectItem></SelectContent></Select>
          <div className="flex items-center gap-2"><Switch id="pipeline-show-test" checked={showTest} onCheckedChange={setShowTest} /><Label htmlFor="pipeline-show-test" className="text-xs text-muted-foreground">Show test leads</Label></div>
        </div>
      </div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Leads" value={groups.leads.length} subtitle={formatCompactMoney(sum(groups.leads))} icon={Users} tint="bg-red/10" iconColor="text-red" />
        <KpiCard label="Offers" value={groups.offers.length} subtitle={formatCompactMoney(sum(groups.offers))} icon={FileText} tint="bg-amber-100" iconColor="text-amber-600" />
        <KpiCard label="Contracts" value={groups.contracts.length} subtitle={formatCompactMoney(sum(groups.contracts))} icon={Handshake} tint="bg-blue-100" iconColor="text-blue-600" />
        <KpiCard label="Purchased" value={groups.purchased.length} subtitle={formatCompactMoney(sum(groups.purchased))} icon={BadgeDollarSign} tint="bg-emerald-100" iconColor="text-emerald-600" />
      </div>
      {loading ? <div className="rounded-2xl border-black/5 bg-card py-20 text-center text-sm text-muted-foreground shadow-sm">Loading pipeline…</div> : error ? <div role="alert" className="rounded-2xl border border-red/20 bg-red/5 p-6 text-sm text-red">{error}</div> : view === "kanban" ? <PipelineBoard leads={filtered} onSelect={(lead) => setSelectedId(lead.id)} onMove={moveLead} onDelete={setDeleteCandidate} /> : <SellerLeadsTable leads={filtered} onSelect={(lead) => setSelectedId(lead.id)} />}
      <LeadDetailSheet lead={selected} open={selected !== null} onOpenChange={(open) => { if (!open) setSelectedId(null); }} onStageChange={updateStage} onNotesSave={updateNotes} onDelete={deleteLead} />
      <AlertDialog open={deleteCandidate !== null} onOpenChange={(open) => { if (!open) setDeleteCandidate(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this seller lead?</AlertDialogTitle><AlertDialogDescription>This permanently removes the lead and cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { if (deleteCandidate) void deleteLead(deleteCandidate.id); setDeleteCandidate(null); }}>Delete lead</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
