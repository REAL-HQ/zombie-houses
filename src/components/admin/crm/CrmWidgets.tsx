import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Users, FileText, Handshake, BadgeDollarSign, ArrowUpRight, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";
import { computeLeadScore, GROUPS, FOCUS, matchesFocus, stageAggregate } from "@/lib/crm";
import { formatMoney } from "@/lib/pipeline-config";
import type { SellerLead } from "@/lib/seller-lead-admin";
import { useCrm } from "./CrmProvider";
import { cn } from "@/lib/utils";
export const tones = {
  red: "text-red bg-red/10",
  amber: "text-crm-attention bg-crm-attention/10",
  blue: "text-crm-contract bg-crm-contract/10",
  green: "text-crm-positive bg-crm-positive/10",
  muted: "text-muted-foreground bg-muted",
};
export function ScoreBadge({ lead }: { lead: SellerLead }) {
  const result = computeLeadScore(lead);
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            data-crm-score
              aria-label={`${result.band} Lead Score ${result.score}`}
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
              tones[result.band === "hot" ? "red" : result.band === "warm" ? "amber" : "muted"],
            )}
          >
            {result.score}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="capitalize">
            {result.band} · {result.score}/100
          </p>
          {result.reasons.length ? (
            result.reasons.map((r) => <p key={r}>{r}</p>)
          ) : (
            <p>No Strong Signals Yet</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
export function StageCards({ leads }: { leads: SellerLead[] }) {
  const { goals, tasks, activities } = useCrm();
  const icons = [Users, FileText, Handshake, BadgeDollarSign];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {GROUPS.map((g, i) => {
        const a = stageAggregate(leads, g.stages);
        const goal = goals?.[g.goal] ?? 0;
        const month = new Date().toISOString().slice(0, 7);
        const monthly = leads.filter(
          (l) =>
            l.created_at.startsWith(month) && (g.stages as readonly string[]).includes(l.stage),
        ).length;
        const pct = goal > 0 ? Math.round((monthly / goal) * 100) : 0;
        const Icon = icons[i] ?? Users;
        const alert =
          i === 0
            ? leads.filter((l) => matchesFocus(l, "new")).length
            : i === 1
              ? leads.filter((l) => matchesFocus(l, "offers", tasks, activities)).length
              : i === 2
                ? a.count
                : Math.max(0, goal - monthly);
        return (
          <article key={g.key} className="rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-muted-foreground">{g.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{g.subtitle}</p>
              </div>
              <div className={cn("rounded-lg p-2.5", tones[g.tone])}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-4 font-display text-4xl">{a.count}</p>
            {goal > 0 && (
              <div className="mt-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Goal: {goal}</span>
                  <span>{pct}%</span>
                </div>
                <progress
                  aria-label={`${g.title} Goal Progress`}
                  className="mt-2 h-1.5 w-full accent-red"
                  value={Math.min(pct, 100)}
                  max={100}
                />
              </div>
            )}
            {alert > 0 && (
              <p
                className={cn(
                  "mt-4 inline-block rounded-full px-2 py-1 text-[10px] font-semibold",
                  tones[g.tone],
                )}
              >
                {alert}{" "}
                {i === 0
                  ? "Leads Need First Contact"
                  : i === 1
                    ? "Offers Awaiting Response"
                    : i === 2
                      ? "Closing"
                      : "Deals Needed To Hit Goal"}
              </p>
            )}
            <div className="mt-4 space-y-2 border-t pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Total Value</span>
                <strong>{formatMoney(a.value)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Profit Potential</span>
                <strong className="text-crm-positive">{formatMoney(a.profit)}</strong>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function FocusChips({
  leads,
  active,
  onChange,
}: {
  leads: SellerLead[];
  active: string;
  onChange: (key: string) => void;
}) {
  const { tasks, activities } = useCrm();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="mr-2 text-sm">Today's Focus</h2>
      {FOCUS.filter((f) => f.key !== "offers").map((f) => {
        const count = leads.filter((l) => matchesFocus(l, f.key, tasks, activities)).length;
        return (
          <Button
            key={f.key}
            size="sm"
            variant="ghost"
            className={cn(
              "h-auto whitespace-normal px-3 py-2 text-xs",
              tones[f.tone],
              active === f.key && "ring-2 ring-red",
            )}
            onClick={() => onChange(active === f.key ? "" : f.key)}
          >
            {count} {f.label}
          </Button>
        );
      })}
      {active && (
        <Button variant="link" size="sm" onClick={() => onChange("")}>
          Clear Filter
        </Button>
      )}
    </div>
  );
}
export function GoalsEditor() {
  const { goals, userId, refreshCrm } = useCrm();
  const [values, setValues] = useState({
    leads_monthly: 0,
    offers_monthly: 0,
    contracts_monthly: 0,
    purchased_monthly: 0,
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (goals)
      setValues({
        leads_monthly: goals.leads_monthly,
        offers_monthly: goals.offers_monthly,
        contracts_monthly: goals.contracts_monthly,
        purchased_monthly: goals.purchased_monthly,
      });
  }, [goals]);
  async function save() {
    if (Object.values(values).some((v) => !Number.isInteger(v) || v < 0 || v > 1000000)) {
      toast.error("Enter Whole Goals Between 0 And 1,000,000");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("crm_goals")
      .upsert({
        ...values,
        id: "default",
        updated_at: new Date().toISOString(),
        updated_by: userId,
      });
    setSaving(false);
    if (error) toast.error("Unable To Save Goals");
    else {
      toast.success("Goals Saved");
      await refreshCrm();
    }
  }
  return (
    <div className="space-y-4">
      {GROUPS.map((g) => (
        <div key={g.goal}>
          <Label htmlFor={`goal-${g.goal}`}>
            {g.title.charAt(0) + g.title.slice(1).toLowerCase()} Monthly
          </Label>
          <Input
            id={`goal-${g.goal}`}
            type="number"
            min={0}
            max={1000000}
            className="mt-2"
            value={values[g.goal]}
            onChange={(e) => setValues({ ...values, [g.goal]: Number(e.target.value) })}
          />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Goals Of Zero Hide The Goal Bar.</p>
      <Button disabled={saving} onClick={() => void save()}>
        {saving ? "Saving…" : "Save Goals"}
      </Button>
    </div>
  );
}
export function GoalsDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Target />
          Goals
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Pipeline Goals</DialogTitle>
          <DialogDescription>Monthly Targets For Your Acquisition Team</DialogDescription>
        </DialogHeader>
        <GoalsEditor />
      </DialogContent>
    </Dialog>
  );
}
export function LeadLink({ lead, children }: { lead: SellerLead; children: React.ReactNode }) {
  return (
    <Link
      to="/admin/leads/$leadId"
      params={{ leadId: lead.id }}
      search={{ test: lead.is_test ? 1 : 0 }}
      className="hover:text-red"
    >
      {children}
      <ArrowUpRight className="ml-1 inline h-3 w-3" />
    </Link>
  );
}
