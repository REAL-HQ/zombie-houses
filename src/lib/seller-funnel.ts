import { z } from "zod";

export const SELLER_LEAD_SESSION_KEY = "zh_seller_lead";
export const SELLER_ATTRIBUTION_KEY = "zh_attribution";

export const SELLER_TIMELINES = ["asap", "1_month", "3_months", "6_months"] as const;
export const LEGACY_SELLER_TIMELINES = ["1_3_months", "3_6_months", "6_12_months"] as const;

/** Map previously stored chip values onto the current set. */
export const SELLER_TIMELINE_ALIASES: Record<string, (typeof SELLER_TIMELINES)[number]> = {
  "1_3_months": "1_month",
  "3_6_months": "3_months",
  "6_12_months": "6_months",
};

export const SELLER_TIMELINE_LABELS: Record<string, string> = {
  asap: "ASAP",
  "1_month": "1 Month",
  "3_months": "3 Months",
  "6_months": "6 Months",
  // Keep legacy keys readable in CRM/email until rows are remapped.
  "1_3_months": "1 Month",
  "3_6_months": "3 Months",
  "6_12_months": "6 Months",
};

export const SELLER_TIMELINE_OPTIONS = SELLER_TIMELINES.map((value) => ({
  value,
  label: SELLER_TIMELINE_LABELS[value],
}));

export function normalizeSellerTimeline(value: string | null | undefined): (typeof SELLER_TIMELINES)[number] | null {
  if (!value) return null;
  if ((SELLER_TIMELINES as readonly string[]).includes(value)) return value as (typeof SELLER_TIMELINES)[number];
  return SELLER_TIMELINE_ALIASES[value] ?? null;
}

export function sellerTimelineLabel(value: string | null | undefined): string {
  if (!value) return "—";
  return SELLER_TIMELINE_LABELS[value] ?? value;
}

export const addressComponentsSchema = z.object({
  line1: z.string().trim().max(200),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  postcode: z.string().trim().max(20),
  county: z.string().trim().max(100),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  provider: z.literal("photon"),
  osm_id: z.string().trim().max(100),
});

export type AddressComponents = z.infer<typeof addressComponentsSchema>;

export function normalizeSellerPhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  const national = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(national) ? `+1${national}` : null;
}

export const sellerContactSchema = z.object({
  address: z.string().trim().min(5, "Enter your property address.").max(300),
  first_name: z.string().trim().min(1, "Enter your first name.").max(80),
  last_name: z.string().trim().min(1, "Enter your last name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  phone: z.string().trim().max(40).refine((value) => normalizeSellerPhone(value) !== null, "Enter a valid 10-digit US mobile number."),
  timeline: z.preprocess((value) => typeof value === "string" ? normalizeSellerTimeline(value) : value, z.enum(SELLER_TIMELINES, { errorMap: () => ({ message: "Choose how soon you want to sell." }) })),
});

export type SellerContact = z.infer<typeof sellerContactSchema>;

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const sellerAttributionSchema = z.object({
  landing_page: optionalText(2000),
  referrer: optionalText(2000),
  utm_source: optionalText(200),
  utm_medium: optionalText(200),
  utm_campaign: optionalText(300),
  utm_term: optionalText(300),
  utm_content: optionalText(300),
  gclid: optionalText(300),
  fbclid: optionalText(300),
});

export type SellerAttribution = z.infer<typeof sellerAttributionSchema>;

export const SELLER_ANSWER_QUESTIONS = {
  address_confirmed: "Did we find your home?",
  is_owner: "Are You The Owner Of This Property?",
  has_agent: "Are You Already Working With A Real Estate Agent?",
  property_type: "What Type Of Property Are You Selling?",
  bedrooms: "Please Confirm Your Home Details",
  bathrooms: "Please Confirm Your Home Details",
  pool: "Does Your Property Have A Pool?",
  garage_spaces: "How Many Covered Parking Spaces Do You Have?",
  carport_spaces: "How Many Covered Parking Spaces Do You Have?",
  occupancy: "Is anyone living in the house?",
  condition: "What is the current condition of the property?",
  asking_price: "Asking Price",
  best_cash_price: "Your Best Price If We Pay Cash & Closing Quickly",
  sell_reason: "What's Your Reason For Selling?",
  sell_reason_other: "What's Your Reason For Selling? — Other",
} as const;

export type SellerAnswerKey = keyof typeof SELLER_ANSWER_QUESTIONS;
export type SellerAnswerValue = string | number | boolean | null;
export type SellerAnswers = Partial<Record<SellerAnswerKey, SellerAnswerValue>>;

const count = z.number().min(0).max(30).nullable().optional();
const money = z.number().min(0).max(100_000_000).nullable().optional();

export const sellerAnswerFieldsSchema = z.object({
  address_confirmed: z.boolean().optional(),
  is_owner: z.boolean().optional(),
  has_agent: z.boolean().optional(),
  property_type: z.enum(["Single Family", "Townhouse", "Condo", "Mobile Home", "Multi-Family", "Land", "Not Sure"]).optional(),
  bedrooms: count,
  bathrooms: count,
  pool: z.enum(["No", "In-ground", "Above Ground", "Community Pool"]).optional(),
  garage_spaces: z.number().int().min(0).max(30).optional(),
  carport_spaces: z.number().int().min(0).max(30).optional(),
  occupancy: z.enum(["Owner occupied", "Tenant occupied", "Vacant"]).optional(),
  condition: z.enum(["Excellent", "Good", "Fair", "Poor"]).optional(),
  asking_price: money,
  best_cash_price: money,
  sell_reason: z.enum(["Need Quick Sale", "Distressed Property", "Foreclosure", "Financial Difficulties", "Tired Landlord", "Tenant Issues", "Divorce", "Inheritance", "Job Relocation", "Emergency Reasons", "Other"]).optional(),
  sell_reason_other: z.string().trim().max(300).nullable().optional(),
}).strict();

export const sellerAnswerPatchSchema = sellerAnswerFieldsSchema.refine((patch) => Object.keys(patch).length > 0, "At least one answer is required.");

export type SellerAnswerPatch = z.infer<typeof sellerAnswerPatchSchema>;

export function isTestSeller(firstName: string, lastName: string, email: string): boolean {
  return firstName.trim().toUpperCase() === "TEST" || lastName.trim().toUpperCase() === "TEST" || email.trim().toLowerCase().endsWith("@example.com");
}

export type SellerLeadSession = { leadId: string; token: string };

export function readSellerLeadSession(storage?: Pick<Storage, "getItem">): SellerLeadSession | null {
  try {
    const raw = storage?.getItem(SELLER_LEAD_SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const leadId = Reflect.get(parsed, "leadId");
    const token = Reflect.get(parsed, "token");
    if (typeof leadId !== "string" || !/^[0-9a-f-]{36}$/i.test(leadId) || typeof token !== "string" || !/^[0-9a-f]{64}$/i.test(token)) return null;
    return { leadId, token };
  } catch {
    return null;
  }
}

export function captureSellerAttribution(search: string, landingPage: string, referrer: string, storage?: Pick<Storage, "getItem" | "setItem">, attributionKey = SELLER_ATTRIBUTION_KEY): SellerAttribution {
  try {
    const existing = storage?.getItem(attributionKey);
    if (existing) return sellerAttributionSchema.parse(JSON.parse(existing));
  } catch {
    // Replace malformed or unavailable storage with fresh first-touch attribution.
  }
  const params = new URLSearchParams(search);
  const attribution: SellerAttribution = {
    landing_page: landingPage || null,
    referrer: referrer || null,
    utm_source: params.get("utm_source"),
    utm_medium: params.get("utm_medium"),
    utm_campaign: params.get("utm_campaign"),
    utm_term: params.get("utm_term"),
    utm_content: params.get("utm_content"),
    gclid: params.get("gclid"),
    fbclid: params.get("fbclid"),
  };
  try {
    storage?.setItem(attributionKey, JSON.stringify(attribution));
  } catch {
    // Submission still works when session storage is unavailable.
  }
  return attribution;
}

export function readSellerAttribution(storage?: Pick<Storage, "getItem">, attributionKey = SELLER_ATTRIBUTION_KEY): SellerAttribution {
  try {
    return sellerAttributionSchema.parse(JSON.parse(storage?.getItem(attributionKey) ?? "null"));
  } catch {
    return {};
  }
}
