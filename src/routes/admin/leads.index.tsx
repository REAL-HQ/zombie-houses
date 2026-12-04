import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { CheckCircle2, Clock, MessageCircle, Users } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { KpiCard } from "@/components/admin/KpiCard";
import { LeadFiltersBar } from "@/components/admin/LeadFiltersBar";
import { CrmLeadTable } from "@/components/admin/crm/CrmLeadTable";
import { LeadDetailSheet } from "@/components/admin/LeadDetailSheet";
import { useCrm } from "@/components/admin/crm/CrmProvider";
import {
  DEFAULT_LEAD_FILTERS,
  filterSellerLeads,
  type LeadFilters,
  type SellerLead,
} from "@/lib/seller-lead-admin";

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  status: fallback(z.string(), "all").default("all"),
  stage: fallback(z.string(), "all").default("all"),
  timeline: fallback(z.string(), "all").default("all"),
  sms: fallback(z.string(), "all").default("all"),
  date: fallback(z.string(), "all").default("all"),
  test: z
    .union([z.boolean(), z.number(), z.string()])
    .optional()
    .transform((v) => v === true || v === 1 || v === "1"),
  sort: z.string().optional(),
  lead: z.string().uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/admin/leads/")({
  validateSearch: zodValidator(searchSchema),
  ssr: false,
  head: () => ({
    meta: [
      { title: "Seller Leads | Zombie Houses Back Office" },
      { name: "description", content: "Review and manage Zombie Houses seller leads." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Seller Leads | Zombie Houses Back Office" },
      { property: "og:description", content: "Internal seller lead management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellerLeadsPage,
});

function SellerLeadsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/leads" });
  const { leads, loading, error, updateStage, updateNotes, deleteLead } = useCrm();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const filters: LeadFilters = {
    search: search.q,
    status: ["complete", "partial"].includes(search.status)
      ? (search.status as LeadFilters["status"])
      : "all",
    stage: search.stage as LeadFilters["stage"],
    timeline: search.timeline as LeadFilters["timeline"],
    sms: ["yes", "no"].includes(search.sms) ? (search.sms as LeadFilters["sms"]) : "all",
    date: ["today", "7d", "30d"].includes(search.date)
      ? (search.date as LeadFilters["date"])
      : "all",
    showTest: Boolean(search.test),
  };
  const filtered = useMemo(() => filterSellerLeads(leads, filters), [leads, search]);
  const kpiLeads = useMemo(
    () => leads.filter((lead) => search.test || !lead.is_test),
    [leads, search.test],
  );
  const selected = selectedId
    ? (leads.find((lead) => lead.id === selectedId && (search.test || !lead.is_test)) ?? null)
    : null;

  useEffect(() => {
    if (search.lead) setSelectedId(search.lead);
  }, [search.lead]);

  function closeDetail() {
    setSelectedId(null);
    if (search.lead)
      void navigate({ search: (current) => ({ ...current, lead: undefined }), replace: true });
  }

  function updateFilters(next: LeadFilters) {
    void navigate({
      search: {
        q: next.search,
        status: next.status,
        stage: next.stage,
        timeline: next.timeline,
        sms: next.sms,
        date: next.date,
        test: next.showTest,
        lead: search.lead,
      },
      replace: true,
    });
  }

  return (
    <div className="mx-auto max-w-[1800px]">
      <PageHeader
        title="Seller Leads"
        description="Every homeowner who started the cash-offer funnel"
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Leads"
          value={kpiLeads.length}
          subtitle="Seller funnel starts"
          icon={Users}
          tint="bg-red/10"
          iconColor="text-red"
        />
        <KpiCard
          label="Complete"
          value={kpiLeads.filter((lead) => lead.status === "complete").length}
          subtitle="Finished all 12 steps"
          icon={CheckCircle2}
          tint="bg-emerald-100"
          iconColor="text-emerald-600"
        />
        <KpiCard
          label="Partial"
          value={kpiLeads.filter((lead) => lead.status === "partial").length}
          subtitle="Dropped off mid-funnel"
          icon={Clock}
          tint="bg-amber-100"
          iconColor="text-amber-600"
        />
        <KpiCard
          label="SMS Opted-In"
          value={kpiLeads.filter((lead) => lead.sms_opt_in).length}
          subtitle="Consent to text"
          icon={MessageCircle}
          tint="bg-blue-100"
          iconColor="text-blue-600"
        />
      </div>
      <LeadFiltersBar filters={filters} onChange={updateFilters} />
      {loading ? (
        <div className="rounded-2xl border-black/5 bg-card py-20 text-center text-sm text-muted-foreground shadow-sm">
          Loading seller leads…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red/20 bg-red/5 p-6 text-sm text-red"
        >
          {error}
        </div>
      ) : (
        <CrmLeadTable leads={filtered} scoreSort={search.sort === "score"} />
      )}
      <LeadDetailSheet
        lead={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) closeDetail();
        }}
        onStageChange={updateStage}
        onNotesSave={updateNotes}
        onDelete={deleteLead}
      />
    </div>
  );
}
