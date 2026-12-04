import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  CONSENT_VERSION,
  SMS_CONSENT_DISCLOSURE,
  SMS_CONSENT_LABEL,
  SUBMIT_CONSENT_LINE,
} from "./sell-funnel-consent";
import {
  SELLER_ANSWER_QUESTIONS,
  addressComponentsSchema,
  isTestSeller,
  normalizeSellerPhone,
  sellerAnswerFieldsSchema,
  sellerAnswerPatchSchema,
  sellerAttributionSchema,
  sellerContactSchema,
  type SellerAnswerKey,
  type SellerAnswerValue,
} from "./seller-funnel";
import { equalSellerLeadHashes, generateSellerLeadToken, hashSellerLeadToken } from "./seller-funnel-security.server";

import { sellerLeadAttribution } from "./seller-flow";

const tokenSchema = z.string().regex(/^[0-9a-f]{64}$/i);
const leadIdSchema = z.string().uuid();

const createSchema = sellerContactSchema.extend({
  address_components: addressComponentsSchema.nullable().optional(),
  sms_opt_in: z.boolean(),
  base_path: z.enum(["/sell", "/offers"]).default("/sell"),
  page_url: z.string().trim().max(2000),
  attribution: sellerAttributionSchema,
  company: z.string().max(200).refine((value) => value.length === 0, "Submission rejected."),
}).strict();

const updateSchema = z.object({
  leadId: leadIdSchema,
  token: tokenSchema,
  lastStep: z.number().int().min(1).max(12),
  patch: sellerAnswerPatchSchema,
}).strict();

const tokenOnlySchema = z.object({ leadId: leadIdSchema, token: tokenSchema }).strict();
const completeSchema = tokenOnlySchema.extend({
  patch: z.object({
    sell_reason: sellerAnswerFieldsSchema.shape.sell_reason.unwrap(),
    sell_reason_other: z.string().trim().max(300).nullable().optional(),
  }).strict(),
}).strict();

type SellerLeadUpdate = Database["public"]["Tables"]["seller_leads"]["Update"];
type TokenLead = {
  id: string;
  lead_token_hash: string;
  status: string;
  completed_at: string | null;
  answers: Json;
};

function assertPayloadSize(data: unknown, maximum = 20_000): void {
  if (JSON.stringify(data).length > maximum) throw new Error("Submission is too large.");
}

function requestMetadata() {
  const forwarded = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = (getRequestHeader("cf-connecting-ip") || forwarded || getRequestHeader("x-real-ip") || "").slice(0, 200) || null;
  const userAgent = (getRequestHeader("user-agent") || "").slice(0, 1000) || null;
  return { ip, userAgent };
}

async function getTokenLead(leadId: string, token: string): Promise<TokenLead> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: lead, error } = await supabaseAdmin
    .from("seller_leads")
    .select("id,lead_token_hash,status,completed_at,answers")
    .eq("id", leadId)
    .maybeSingle();
  if (error || !lead) throw new Error("Unable to resume this lead.");
  const receivedHash = await hashSellerLeadToken(token);
  if (!equalSellerLeadHashes(receivedHash, lead.lead_token_hash)) throw new Error("Unable to resume this lead.");
  return lead;
}

function assertWritable(lead: TokenLead): void {
  if (lead.status === "partial") return;
  const completedAt = lead.completed_at ? Date.parse(lead.completed_at) : 0;
  if (!completedAt || Date.now() - completedAt > 30 * 60 * 1000) {
    throw new Error("This lead can no longer be edited.");
  }
}

function answerEntries(patch: Record<string, SellerAnswerValue | undefined>) {
  const answeredAt = new Date().toISOString();
  const entries: Record<string, Json> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || !(key in SELLER_ANSWER_QUESTIONS)) continue;
    const answerKey = key as SellerAnswerKey;
    const answer = typeof value === "boolean" ? (value ? "Yes" : "No") : value === null ? "Not sure" : value;
    entries[key] = { question: SELLER_ANSWER_QUESTIONS[answerKey], answer, answered_at: answeredAt };
  }
  return entries;
}

function existingAnswers(value: Json): Record<string, Json> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, Json> : {};
}

export const createSellerLead = createServerFn({ method: "POST" })
  .inputValidator((input) => createSchema.parse(input))
  .handler(async ({ data }) => {
    assertPayloadSize(data);
    const phone = normalizeSellerPhone(data.phone);
    if (!phone) throw new Error("Enter a valid 10-digit US mobile number.");
    const { ip, userAgent } = requestMetadata();
    const now = new Date().toISOString();
    const token = generateSellerLeadToken();
    const leadTokenHash = await hashSellerLeadToken(token);
    const components = data.address_components;
    const timelineAnswers: Record<string, Json> = {
      timeline: {
        question: "How soon are you looking to sell?",
        answer: data.timeline,
        answered_at: now,
      },
    };
    const insert: Database["public"]["Tables"]["seller_leads"]["Insert"] = {
      address: data.address,
      address_line1: components?.line1 ?? null,
      city: components?.city ?? null,
      state: components?.state ?? null,
      postcode: components?.postcode ?? null,
      county: components?.county ?? null,
      lat: components?.lat ?? null,
      lng: components?.lng ?? null,
      address_provider: components?.provider ?? null,
      address_place_id: components?.osm_id ?? null,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email.toLowerCase(),
      phone,
      timeline: data.timeline,
      last_step: 1,
      answers: timelineAnswers,
      sms_opt_in: data.sms_opt_in,
      sms_consent_at: data.sms_opt_in ? now : null,
      sms_consent_text: data.sms_opt_in ? `${SMS_CONSENT_LABEL}\n${SMS_CONSENT_DISCLOSURE}` : null,
      sms_consent_ip: data.sms_opt_in ? ip : null,
      sms_consent_user_agent: data.sms_opt_in ? userAgent : null,
      sms_consent_page_url: data.sms_opt_in ? data.page_url : null,
      submit_consent_text: SUBMIT_CONSENT_LINE,
      consent_version: CONSENT_VERSION,
      consent_ip: ip,
      consent_user_agent: userAgent,
      consent_page_url: data.page_url,
      consent_at: now,
      ...sellerLeadAttribution(data.base_path, data.attribution, data.page_url),
      referrer: data.attribution.referrer ?? null,
      utm_source: data.attribution.utm_source ?? null,
      utm_medium: data.attribution.utm_medium ?? null,
      utm_campaign: data.attribution.utm_campaign ?? null,
      utm_term: data.attribution.utm_term ?? null,
      utm_content: data.attribution.utm_content ?? null,
      gclid: data.attribution.gclid ?? null,
      fbclid: data.attribution.fbclid ?? null,
      is_test: isTestSeller(data.first_name, data.last_name, data.email),
      lead_token_hash: leadTokenHash,
    };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lead, error } = await supabaseAdmin.from("seller_leads").insert(insert).select("id").single();
    if (error) {
      console.error("Seller lead creation failed", error.message);
      throw new Error("We couldn't save your information. Please try again.");
    }
    const { deliverLeadAlertAfterWrite } = await import("./lead-alerts.server");
    void deliverLeadAlertAfterWrite(lead.id, "new");
    return { leadId: lead.id, token };
  });

export const updateSellerLead = createServerFn({ method: "POST" })
  .inputValidator((input) => updateSchema.parse(input))
  .handler(async ({ data }) => {
    assertPayloadSize(data, 16_000);
    const lead = await getTokenLead(data.leadId, data.token);
    assertWritable(lead);
    const patch: SellerLeadUpdate = { ...data.patch };
    patch.answers = { ...existingAnswers(lead.answers), ...answerEntries(data.patch) };
    patch.last_step = data.lastStep;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("seller_leads").update(patch).eq("id", lead.id);
    if (error) throw new Error("We couldn't save your answer. Please try again.");
    return { ok: true };
  });

export const completeSellerLead = createServerFn({ method: "POST" })
  .inputValidator((input) => completeSchema.parse(input))
  .handler(async ({ data }) => {
    assertPayloadSize(data, 8_000);
    const lead = await getTokenLead(data.leadId, data.token);
    assertWritable(lead);
    const now = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("seller_leads").update({
      ...data.patch,
      answers: { ...existingAnswers(lead.answers), ...answerEntries(data.patch) },
      status: "complete",
      completed_at: now,
      last_step: 12,
    }).eq("id", lead.id);
    if (error) throw new Error("We couldn't submit your answers. Please try again.");
    const { deliverLeadAlertAfterWrite } = await import("./lead-alerts.server");
    void deliverLeadAlertAfterWrite(lead.id, "complete");
    return { ok: true };
  });

export const getSellerLeadProgress = createServerFn({ method: "POST" })
  .inputValidator((input) => tokenOnlySchema.parse(input))
  .handler(async ({ data }) => {
    assertPayloadSize(data, 2_000);
    await getTokenLead(data.leadId, data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lead, error } = await supabaseAdmin.from("seller_leads").select("first_name,address,lat,lng,address_confirmed,is_owner,has_agent,property_type,bedrooms,bathrooms,pool,garage_spaces,carport_spaces,occupancy,condition,asking_price,best_cash_price,sell_reason,sell_reason_other").eq("id", data.leadId).single();
    if (error) throw new Error("Unable to resume this lead.");
    return lead;
  });
