import type { Database, Json } from "@/integrations/supabase/types";
import { normalizeSellerTimeline, SELLER_TIMELINES } from "@/lib/seller-funnel";
import type { PipelineStageId } from "@/lib/pipeline-config";

export type SellerLead = Omit<Database["public"]["Tables"]["seller_leads"]["Row"], "lead_token_hash">;

export const SELLER_LEAD_COLUMNS = `
  id, created_at, updated_at, status, stage, stage_changed_at, last_step, completed_at,
  address, address_line1, city, state, postcode, county, lat, lng,
  address_provider, address_place_id, address_confirmed,
  first_name, last_name, email, phone, timeline, is_owner, has_agent,
  property_type, bedrooms, bathrooms, pool, garage_spaces, carport_spaces,
  occupancy, condition, asking_price, best_cash_price, sell_reason,
  sell_reason_other, answers, sms_opt_in, sms_consent_at, sms_consent_text,
  sms_consent_ip, sms_consent_user_agent, sms_consent_page_url,
  submit_consent_text, consent_version, consent_ip, consent_user_agent,
  consent_page_url, consent_at, source, landing_page, referrer,
  utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid,
  fbclid, owner_notes, assigned_to, is_test,
  alert_new_sent_at, alert_complete_sent_at, alert_last_error, arv, offer_amount, next_follow_up_at, last_contacted_at, square_feet
`;

export type LeadFilters = {
  search: string;
  status: "all" | "complete" | "partial";
  stage: "all" | PipelineStageId;
  timeline: "all" | (typeof SELLER_TIMELINES)[number];
  sms: "all" | "yes" | "no";
  date: "all" | "today" | "7d" | "30d";
  showTest: boolean;
};

export const DEFAULT_LEAD_FILTERS: LeadFilters = {
  search: "",
  status: "all",
  stage: "all",
  timeline: "all",
  sms: "all",
  date: "all",
  showTest: false,
};

export function leadFullName(lead: Pick<SellerLead, "first_name" | "last_name">): string {
  return `${lead.first_name} ${lead.last_name}`.trim();
}

export function filterSellerLeads(leads: SellerLead[], filters: LeadFilters): SellerLead[] {
  const query = filters.search.trim().toLowerCase();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return leads.filter((lead) => {
    if (!filters.showTest && lead.is_test) return false;
    if (filters.status !== "all" && lead.status !== filters.status) return false;
    if (filters.stage !== "all" && lead.stage !== filters.stage) return false;
    if (filters.timeline !== "all" && normalizeSellerTimeline(lead.timeline) !== normalizeSellerTimeline(filters.timeline)) return false;
    if (filters.sms !== "all" && lead.sms_opt_in !== (filters.sms === "yes")) return false;
    const created = Date.parse(lead.created_at);
    if (filters.date === "today" && created < startOfToday) return false;
    if (filters.date === "7d" && created < Date.now() - 7 * 86_400_000) return false;
    if (filters.date === "30d" && created < Date.now() - 30 * 86_400_000) return false;
    if (!query) return true;
    return [lead.address, lead.first_name, lead.last_name, lead.phone, lead.email, lead.city]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query));
  });
}

export function formatEt(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function relativeTime(value: string): string {
  const seconds = Math.round((Date.parse(value) - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const ranges: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, unitSeconds] of ranges) {
    if (Math.abs(seconds) >= unitSeconds) return formatter.format(Math.round(seconds / unitSeconds), unit);
  }
  return formatter.format(seconds, "second");
}

export function formatAnswer(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

export function answerValue(answers: Json, key: string): unknown {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return undefined;
  const entry = Reflect.get(answers, key) as unknown;
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return undefined;
  return Reflect.get(entry, "answer");
}

export function consentRecord(lead: SellerLead) {
  return {
    lead_id: lead.id,
    seller: leadFullName(lead),
    property: lead.address,
    sms_consent: {
      opted_in: lead.sms_opt_in,
      timestamp: lead.sms_consent_at,
      ip: lead.sms_consent_ip,
      user_agent: lead.sms_consent_user_agent,
      page_url: lead.sms_consent_page_url,
      consent_version: lead.consent_version,
      exact_text: lead.sms_consent_text,
    },
    form_submission_consent: {
      timestamp: lead.consent_at,
      ip: lead.consent_ip,
      user_agent: lead.consent_user_agent,
      page_url: lead.consent_page_url,
      exact_text: lead.submit_consent_text,
    },
  };
}
