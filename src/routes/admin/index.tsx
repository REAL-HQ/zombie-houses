import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { StageCards, ScoreBadge, tones, LeadLink } from "@/components/admin/crm/CrmWidgets";
import { useCrm } from "@/components/admin/crm/CrmProvider";
import { adminHead, FOCUS, matchesFocus, computeLeadScore } from "@/lib/crm";
import { PIPELINE_STAGES } from "@/lib/pipeline-config";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/admin/")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { test?: number } =>
    s["test"] === 1 || s["test"] === "1" ? { test: 1 } : {},
  head: () => adminHead("Dashboard", "Real Seller Leads, Follow-Ups And Acquisition Performance."),
  component: Dashboard,
});
function Dashboard() {
  const { leads, loading, error, tasks, activities, crmError } = useCrm();
  const { test } = Route.useSearch();
  const visible = leads.filter((l) => test === 1 || !l.is_test);
  const focus = FOCUS.slice(0, 5)
    .map((f) => ({
      ...f,
      count: visible.filter((l) => matchesFocus(l, f.key, tasks, activities)).length,
    }))
    .filter((f) => f.count > 0);
  const hot = [...visible]
    .filter((l) => !["closed", "dead"].includes(l.stage))
    .sort(
      (a, b) =>
        computeLeadScore(b).score - computeLeadScore(a).score ||
        Date.parse(b.created_at) - Date.parse(a.created_at),
    )
    .slice(0, 4);
  if (loading) return <p className="p-10 text-muted-foreground">Loading Dashboard…</p>;
  return (
    <div className="mx-auto max-w-[1800px]">
      <PageHeader title="Dashboard" description="Your Acquisition Business, At A Glance" />
      {(error || crmError) && (
        <p role="alert" className="mb-4 text-red">
          {error || crmError}
        </p>
      )}
      <section className="mb-6">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-lg">Today's Focus</h2>
          <span className="rounded-full bg-red/10 px-2 py-0.5 text-xs text-red">
            {focus.length}
          </span>
        </div>
        {focus.length ? (
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {focus.map((f) => (
              <Link
                key={f.key}
                to="/admin/pipeline"
                search={{ view: "list", focus: f.key, test: test === 1 ? 1 : 0 }}
                className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3"
              >
                <span
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold",
                    tones[f.tone],
                  )}
                >
                  {f.count}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">{f.label}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground">{f.reason}</p>
                </div>
                <span className={cn("rounded-full px-2 py-1 text-[9px] font-bold", tones[f.tone])}>
                  {f.priority}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border bg-card p-5 text-sm text-muted-foreground">
            You're All Caught Up
          </p>
        )}
      </section>
      <StageCards leads={visible} />
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Hot Opportunities</h2>
            <Link
              className="text-xs font-semibold text-red"
              to="/admin/pipeline"
              search={{ view: "list", sort: "score", test: test === 1 ? 1 : 0 }}
            >
              View All <ArrowUpRight className="inline h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {hot.length ? (
              hot.map((l) => (
                <article
                  key={l.id}
                  className="flex items-center gap-4 rounded-lg border bg-card p-4"
                >
                  <ScoreBadge lead={l} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm">
                      <LeadLink lead={l}>{l.address_line1 || l.address}</LeadLink>
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {l.city || "—"} {l.is_test ? "· TEST" : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-1 text-[10px]",
                      tones[computeLeadScore(l).band === "hot" ? "red" : "amber"],
                    )}
                  >
                    {l.timeline === "asap"
                      ? "ASAP"
                      : l.occupancy === "vacant"
                        ? "Vacant"
                        : computeLeadScore(l).band === "hot"
                          ? "Hot"
                          : computeLeadScore(l).band === "warm"
                            ? "Warm"
                            : "Cool"}
                  </span>
                </article>
              ))
            ) : (
              <p className="rounded-lg border bg-card p-8 text-sm text-muted-foreground">
                No Opportunities Yet
              </p>
            )}
          </div>
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Pipeline Overview</h2>
            <Link
              className="text-xs font-semibold text-red"
              to="/admin/pipeline"
              search={{ test: test === 1 ? 1 : 0 }}
            >
              View Full Pipeline →
            </Link>
          </div>
          <div className="rounded-lg border bg-card p-5">
            <div className="mb-4 flex justify-between text-sm">
              <span>Total Leads</span>
              <strong>{visible.length}</strong>
            </div>
            {PIPELINE_STAGES.map((s) => {
              const count = visible.filter((l) => l.stage === s.id).length;
              const pct = visible.length ? Math.round((count / visible.length) * 100) : 0;
              return (
                <div
                  key={s.id}
                  className="mb-3 grid grid-cols-[110px_1fr_48px] items-center gap-3 text-xs"
                >
                  <span className={s.id === "dead" ? "text-muted-foreground" : ""}>{s.label}</span>
                  <progress
                    aria-label={`${s.label} Share`}
                    className="h-2 w-full accent-red"
                    value={count}
                    max={Math.max(visible.length, 1)}
                  />
                  <span className="text-right text-muted-foreground">
                    {count} · {pct}%
                  </span>
                </div>
              );
            })}
            <div className="mt-5 flex flex-wrap gap-3 border-t pt-4 text-[10px]">
              {(["Discovery", "Intent", "Commitment", "Outcome"] as const).map((label, i) => (
                <span
                  key={label}
                  className={cn(
                    "rounded-full px-2 py-1",
                    tones[(["red", "amber", "blue", "green"] as const)[i] ?? "red"],
                  )}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
