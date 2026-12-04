import { z } from "zod";
import type { SellerLead } from "./seller-lead-admin";
import { normalizeSellerPhone } from "./seller-funnel";
export type ScoreLead = Partial<
  Pick<
    SellerLead,
    | "timeline"
    | "condition"
    | "sell_reason"
    | "sell_reason_other"
    | "is_owner"
    | "has_agent"
    | "occupancy"
  >
>;
export function computeLeadScore(lead: ScoreLead) {
  let score = 50;
  const reasons: string[] = [];
  const add = (points: number, reason: string) => {
    score += points;
    if (points > 0) reasons.push(reason);
  };
  if (lead.timeline)
    add(
      ({ asap: 20, "1_month": 10, "3_months": 0, "6_months": -10 } as Record<string, number>)[
        lead.timeline
      ] ?? 0,
      lead.timeline === "asap" ? "Selling ASAP" : "Selling Within One Month",
    );
  if (lead.condition)
    add(
      /major|teardown|fire|hoard|poor/i.test(lead.condition)
        ? 15
        : /good|excellent|move.in/i.test(lead.condition)
          ? -5
          : 0,
      "Significant Property Repairs",
    );
  if (
    /foreclos|financial.difficult|behind|payment|inherit|probate|divorc|landlord|relocat|code.violation/i.test(
      `${lead.sell_reason ?? ""} ${lead.sell_reason_other ?? ""}`,
    )
  )
    add(15, "Motivated Seller");
  if (lead.is_owner != null) add(lead.is_owner ? 5 : -5, "Property Owner");
  if (lead.has_agent != null) add(lead.has_agent ? -5 : 5, "No Agent");
  if (lead.occupancy) add(/vacant/i.test(lead.occupancy) ? 10 : 0, "Vacant Property");
  score = Math.min(100, Math.max(0, score));
  return {
    score,
    band: score >= 75 ? ("hot" as const) : score >= 50 ? ("warm" as const) : ("cool" as const),
    reasons,
  };
}
export type FocusKey =
  | "new"
  | "due"
  | "offers"
  | "stale"
  | "negotiating"
  | "appointments"
  | "contracts"
  | "hot";
export type TaskLike = { lead_id: string; due_at: string | null; completed_at: string | null };
export type ActivityLike = { lead_id: string; created_at: string };
export const FOCUS = [
  {
    key: "new",
    label: "New Leads Need First Contact",
    priority: "Critical",
    reason: "New Leads Without A Contact Record",
    tone: "red",
  },
  {
    key: "due",
    label: "Offers Need Follow-Up",
    priority: "High",
    reason: "Follow-Ups Or Open Tasks Due Today",
    tone: "amber",
  },
  {
    key: "offers",
    label: "Offers Awaiting Response",
    priority: "Medium",
    reason: "Offers In Stage For 3+ Days",
    tone: "amber",
  },
  {
    key: "stale",
    label: "No Contact In 5+ Days",
    priority: "Medium",
    reason: "No Recent Activity Or Contact",
    tone: "muted",
  },
  {
    key: "negotiating",
    label: "Stuck In Negotiating (8+ Days)",
    priority: "Medium",
    reason: "Negotiations Need Attention",
    tone: "red",
  },
  {
    key: "appointments",
    label: "Appointments Scheduled",
    priority: "Medium",
    reason: "Appointment Stage",
    tone: "red",
  },
  {
    key: "contracts",
    label: "Under Contract",
    priority: "Medium",
    reason: "Secured Deals",
    tone: "blue",
  },
  {
    key: "hot",
    label: "High-Score Leads",
    priority: "High",
    reason: "Hot Opportunities",
    tone: "green",
  },
] as const;
export function matchesFocus(
  lead: SellerLead,
  key: string,
  tasks: TaskLike[] = [],
  activities: ActivityLike[] = [],
  now = new Date(),
) {
  const day = 86400000;
  const age = (date: string) => now.getTime() - Date.parse(date);
  const active = !["closed", "dead"].includes(lead.stage);
  // Calendar-day comparison in the business timezone includes all of today through midnight.
  const dateKey = (date: string) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(date));
  const today = dateKey(now.toISOString());
  const due = (date: string | null) => Boolean(date && dateKey(date) <= today);
  if (key === "new") return lead.stage === "new" && !lead.last_contacted_at;
  if (key === "due")
    return (
      active &&
      (due(lead.next_follow_up_at) ||
        tasks.some((t) => t.lead_id === lead.id && !t.completed_at && due(t.due_at)))
    );
  if (key === "offers") return lead.stage === "offer_made" && age(lead.stage_changed_at) >= 3 * day;
  if (key === "negotiating")
    return lead.stage === "negotiating" && age(lead.stage_changed_at) >= 8 * day;
  if (key === "appointments") return lead.stage === "appointment";
  if (key === "contracts") return lead.stage === "under_contract";
  if (key === "hot") return computeLeadScore(lead).band === "hot";
  if (key === "stale") {
    const latest = Math.max(
      Date.parse(lead.created_at),
      lead.last_contacted_at ? Date.parse(lead.last_contacted_at) : 0,
      ...activities.filter((a) => a.lead_id === lead.id).map((a) => Date.parse(a.created_at)),
    );
    return active && now.getTime() - latest >= 5 * day;
  }
  return true;
}
export const GROUPS = [
  {
    key: "leads",
    title: "LEADS",
    subtitle: "New Opportunities",
    stages: ["new", "contacted", "appointment"],
    tone: "red",
    goal: "leads_monthly",
  },
  {
    key: "offers",
    title: "OFFERS",
    subtitle: "Active Proposals",
    stages: ["offer_made", "follow_up", "negotiating"],
    tone: "amber",
    goal: "offers_monthly",
  },
  {
    key: "contracts",
    title: "CONTRACTS",
    subtitle: "Secured Deals",
    stages: ["under_contract"],
    tone: "blue",
    goal: "contracts_monthly",
  },
  {
    key: "purchased",
    title: "PURCHASED",
    subtitle: "Closed Deals",
    stages: ["closed"],
    tone: "green",
    goal: "purchased_monthly",
  },
] as const;
export function stageAggregate(leads: SellerLead[], stages: readonly string[]) {
  const selected = leads.filter((l) => stages.includes(l.stage));
  const valued = selected.filter((l) => l.offer_amount != null || l.asking_price != null);
  const profit = selected.filter((l) => l.arv != null && l.offer_amount != null);
  return {
    count: selected.length,
    value: valued.length
      ? valued.reduce((sum, l) => sum + (l.offer_amount ?? l.asking_price ?? 0), 0)
      : null,
    profit: profit.length
      ? profit.reduce((sum, l) => sum + (l.arv ?? 0) - (l.offer_amount ?? 0), 0)
      : null,
  };
}
export const manualLeadSchema = z
  .object({
    address: z.string().trim().min(5).max(300),
    first_name: z.string().trim().min(1).max(80),
    last_name: z.string().trim().max(80).default(""),
    email: z
      .string()
      .trim()
      .max(254)
      .default("")
      .refine((v) => !v || z.string().email().safeParse(v).success, "Enter A Valid Email"),
    phone: z
      .string()
      .trim()
      .max(40)
      .default("")
      .refine((v) => !v || normalizeSellerPhone(v) !== null, "Enter A Valid US Phone"),
    city: z.string().trim().max(100).default(""),
    state: z.string().trim().max(100).default(""),
    postcode: z.string().trim().max(20).default(""),
    asking_price: z.number().min(0).max(100000000).nullable().default(null),
    arv: z.number().min(0).max(100000000).nullable().default(null),
    bedrooms: z.number().min(0).max(30).nullable().default(null),
    bathrooms: z.number().min(0).max(30).nullable().default(null),
    square_feet: z.number().int().min(0).max(1000000).nullable().default(null),
    timeline: z.enum(["asap", "1_month", "3_months", "6_months"]).nullable().default(null),
    condition: z.string().trim().max(200).default(""),
    owner_notes: z.string().trim().max(4000).default(""),
  })
  .strict()
  .refine((v) => Boolean(v.email || v.phone), {
    path: ["phone"],
    message: "Phone Or Email Is Required",
  });
export function adminHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Zombie Houses Back Office` },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: `${title} | Zombie Houses Back Office` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
