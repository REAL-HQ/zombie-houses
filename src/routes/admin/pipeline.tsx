import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator } from "@tanstack/zod-adapter";
import { Kanban, List, Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/PageHeader";
import { PipelineBoard } from "@/components/admin/PipelineBoard";
import { CrmLeadTable } from "@/components/admin/crm/CrmLeadTable";
import { StageCards, FocusChips, GoalsDialog } from "@/components/admin/crm/CrmWidgets";
import { useCrm } from "@/components/admin/crm/CrmProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { adminHead, matchesFocus } from "@/lib/crm";
import { DEFAULT_LEAD_FILTERS, filterSellerLeads, type SellerLead } from "@/lib/seller-lead-admin";
import { getPipelineStage, type PipelineStageId } from "@/lib/pipeline-config";
const searchSchema = z.object({
  view: z.enum(["kanban", "list"]).default("kanban").catch("kanban"),
  q: z.string().default(""),
  focus: z.string().default(""),
  sort: z.string().default(""),
  test: z
    .union([z.number(), z.string(), z.boolean()])
    .optional()
    .transform((v) => (v === 1 || v === "1" || v === true ? 1 : 0)),
});
export const Route = createFileRoute("/admin/pipeline")({
  ssr: false,
  validateSearch: zodValidator(searchSchema),
  head: () => adminHead("Pipeline", "Track Every Property From First Contact To Purchase."),
  component: PipelinePage,
});
function PipelinePage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/pipeline" });
  const { leads, loading, error, updateStage, tasks, activities, setAddOpen } = useCrm();
  const visible = leads.filter((l) => search.test === 1 || !l.is_test);
  const filtered = filterSellerLeads(visible, {
    ...DEFAULT_LEAD_FILTERS,
    showTest: true,
    search: search.q,
  }).filter((l) => matchesFocus(l, search.focus, tasks, activities));
  const change = (values: Partial<typeof search>) =>
    void navigate({ search: (current) => ({ ...current, ...values }), replace: true });
  async function move(lead: SellerLead, stage: PipelineStageId) {
    try {
      await updateStage(lead.id, stage);
      toast.success(`Moved To ${getPipelineStage(stage).label}`);
    } catch {}
  }
  return (
    <div className="mx-auto max-w-[1900px]">
      <PageHeader
        title="Pipeline"
        description="Track Every Property From First Contact To Purchase"
      />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Input
          aria-label="Search Pipeline"
          placeholder="Search Properties Or Sellers…"
          className="min-w-48 flex-1 bg-card sm:max-w-sm"
          value={search.q}
          onChange={(e) => change({ q: e.target.value })}
        />
        <div className="flex rounded-lg border bg-card p-1">
          <Button
            variant={search.view === "kanban" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => change({ view: "kanban" })}
          >
            <Kanban />
            Kanban
          </Button>
          <Button
            variant={search.view === "list" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => change({ view: "list" })}
          >
            <List />
            List
          </Button>
        </div>
        <GoalsDialog />
        <Button
          className="bg-crm-positive text-primary-foreground hover:bg-crm-positive/90"
          onClick={() => setAddOpen(true)}
        >
          <Plus />
          Add Lead
        </Button>
        <Button variant="outline" size="icon" asChild>
          <Link to="/admin/settings" aria-label="Pipeline Settings">
            <Settings />
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Switch
            id="crm-test"
            checked={search.test === 1}
            onCheckedChange={(v) => change({ test: v ? 1 : 0 })}
          />
          <Label htmlFor="crm-test" className="text-xs">
            Show Test
          </Label>
        </div>
      </div>
      <StageCards leads={visible} />
      <div className="my-5">
        <FocusChips leads={visible} active={search.focus} onChange={(focus) => change({ focus })} />
      </div>
      {loading ? (
        <p className="p-10 text-muted-foreground">Loading Pipeline…</p>
      ) : error ? (
        <p role="alert" className="text-red">
          {error}
        </p>
      ) : search.view === "kanban" ? (
        <PipelineBoard
          leads={filtered}
          onSelect={(lead) =>
            void navigate({
              to: "/admin/leads/$leadId",
              params: { leadId: lead.id },
              search: { test: lead.is_test ? 1 : 0 },
            })
          }
          onMove={move}
          onDelete={(lead) =>
            void navigate({ to: "/admin/leads/$leadId", params: { leadId: lead.id } })
          }
        />
      ) : (
        <CrmLeadTable leads={filtered} scoreSort={search.sort === "score"} />
      )}
    </div>
  );
}
