import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { FALLBACK_ALERT_EMAIL, renderLeadAlert, type LeadAlertKind, type LeadAlertLead } from "./lead-alert-email";
import { renderContactMessageAlert, type ContactAlertMessage } from "./contact-alert-email";

const ALERT_COLUMNS = `
  id, created_at, completed_at, status, last_step, address, city, state, postcode, lat, lng,
  first_name, last_name, email, phone, timeline, is_owner, has_agent, property_type,
  bedrooms, bathrooms, pool, garage_spaces, carport_spaces, occupancy, condition,
  asking_price, best_cash_price, sell_reason, sell_reason_other, sms_opt_in, sms_consent_at,
  source, landing_page, referrer, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
  gclid, fbclid, is_test, alert_new_sent_at, alert_complete_sent_at, alert_last_error
`;

type Admin = SupabaseClient<Database>;
type AlertLead = LeadAlertLead & { alert_new_sent_at: string | null; alert_complete_sent_at: string | null; alert_last_error: string | null };
export type AlertDeliveryResult = { attempted: boolean; sent: boolean; configured: boolean; message: string; providerMessageId?: string };

export function leadAlertConfiguration() {
  const provider = "resend";
  const resendConfigured = Boolean(process.env["RESEND_API_KEY"]);
  return {
    provider,
    configured: resendConfigured,
    from: process.env["LEAD_ALERT_FROM"] || "Zombie Houses Leads <leads@zombiehouses.com>",
  };
}

export function getLeadAlertStatus() {
  const configuration = leadAlertConfiguration();
  return { configured: configuration.configured, provider: configuration.provider };
}

async function activeRecipients(admin: Admin): Promise<string[]> {
  const { data, error } = await admin.from("notification_recipients").select("email").eq("active", true).order("created_at", { ascending: true });
  if (error) throw new Error(`Unable to load alert recipients: ${error.message}`);
  const recipients = [...new Set((data ?? []).map((recipient) => recipient.email.toLowerCase()))];
  return recipients.length ? recipients : [FALLBACK_ALERT_EMAIL];
}

async function getAlertLead(admin: Admin, leadId: string): Promise<AlertLead> {
  const { data, error } = await admin.from("seller_leads").select(ALERT_COLUMNS).eq("id", leadId).single();
  if (error || !data) throw new Error(`Unable to load lead for alert: ${error?.message ?? "Not found"}`);
  return data as unknown as AlertLead;
}

async function recordAlertError(admin: Admin, leadId: string, message: string): Promise<void> {
  const safeMessage = message.slice(0, 1000);
  const { error } = await admin.from("seller_leads").update({ alert_last_error: safeMessage }).eq("id", leadId);
  if (error) console.error("Unable to record lead alert error", error.message);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 8_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, redirect: "manual" });
  } finally {
    clearTimeout(timer);
  }
}

async function sendWithResend(lead: AlertLead, kind: LeadAlertKind, recipients: string[]) {
  const configuration = leadAlertConfiguration();
  const apiKey = process.env["RESEND_API_KEY"];
  if (!apiKey) return { sent: false as const, configured: false as const, message: "Email sending is not configured; alert skipped." };
  const message = renderLeadAlert(lead, kind, { publicSiteUrl: process.env["PUBLIC_SITE_URL"] });
  const response = await fetchWithTimeout("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      from: configuration.from,
      to: recipients,
      reply_to: lead.email,
      subject: message.subject,
      html: message.html,
      text: message.text,
      headers: { "X-Entity-Ref-ID": `${lead.id}-${kind}` },
    }),
  });
  const responseText = await response.text();
  if (!response.ok) throw new Error(`Email provider rejected the alert [${response.status}]: ${responseText.slice(0, 600)}`);
  let providerMessageId: string | undefined;
  try {
    const parsed: unknown = JSON.parse(responseText);
    if (parsed && typeof parsed === "object" && typeof Reflect.get(parsed, "id") === "string") providerMessageId = Reflect.get(parsed, "id") as string;
  } catch {
    // A successful provider response without a JSON id is still accepted.
  }
  return { sent: true as const, configured: true as const, message: `Alert sent to ${recipients.length} recipient${recipients.length === 1 ? "" : "s"}.`, providerMessageId };
}

export async function deliverLeadAlert(admin: Admin, leadId: string, kind: LeadAlertKind, options?: { test?: boolean }): Promise<AlertDeliveryResult> {
  try {
    const lead = await getAlertLead(admin, leadId);
    const sentAt = kind === "new" ? lead.alert_new_sent_at : lead.alert_complete_sent_at;
    if (sentAt && !options?.test) return { attempted: false, sent: true, configured: true, message: "This alert was already sent." };
    if (options?.test && !lead.is_test) return { attempted: false, sent: false, configured: getLeadAlertStatus().configured, message: "Test alerts can only be sent for TEST leads." };
    if (!options?.test) {
      const claimedAt = new Date().toISOString();
      const sentColumn = kind === "new" ? "alert_new_sent_at" : "alert_complete_sent_at";
      const claimUpdate: Database["public"]["Tables"]["seller_leads"]["Update"] = { alert_last_error: null };
      claimUpdate[sentColumn] = claimedAt;
      const { data: claimed, error: claimError } = await admin.from("seller_leads")
        .update(claimUpdate)
        .eq("id", leadId).is(sentColumn, null).select("id").maybeSingle();
      if (claimError) throw new Error(`Unable to claim alert delivery: ${claimError.message}`);
      if (!claimed) return { attempted: false, sent: true, configured: getLeadAlertStatus().configured, message: "This alert was already sent." };
    }
    const recipients = await activeRecipients(admin);
    const result = await sendWithResend(lead, kind, recipients);
    if (!result.sent) {
      await recordAlertError(admin, leadId, result.message);
      return { attempted: false, ...result };
    }
    return { attempted: true, ...result };
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Email provider timed out after 8 seconds."
      : error instanceof Error ? error.message : "Unknown email delivery error.";
    console.error("Lead alert delivery failed", message);
    await recordAlertError(admin, leadId, message);
    return { attempted: true, sent: false, configured: getLeadAlertStatus().configured, message };
  }
}

export async function deliverLeadAlertAfterWrite(leadId: string, kind: LeadAlertKind): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await deliverLeadAlert(supabaseAdmin, leadId, kind);
  } catch (error) {
    console.error("Lead alert hook failed", error instanceof Error ? error.message : "Unknown error");
  }
}

type ContactAlertRecord = ContactAlertMessage & { alert_sent_at: string | null; alert_last_error: string | null };
const CONTACT_ALERT_COLUMNS = "id, created_at, name, email, phone, message, sms_opt_in, is_test, alert_sent_at, alert_last_error";

async function getAlertContactMessage(admin: Admin, messageId: string): Promise<ContactAlertRecord> {
  const { data, error } = await admin.from("contact_messages").select(CONTACT_ALERT_COLUMNS).eq("id", messageId).single();
  if (error || !data) throw new Error(`Unable to load contact message for alert: ${error?.message ?? "Not found"}`);
  return data as unknown as ContactAlertRecord;
}

async function recordContactAlertError(admin: Admin, messageId: string, message: string): Promise<void> {
  const { error } = await admin.from("contact_messages").update({ alert_last_error: message.slice(0, 1000) }).eq("id", messageId);
  if (error) console.error("Unable to record contact alert error", error.message);
}

export async function deliverContactMessageAlert(admin: Admin, messageId: string): Promise<AlertDeliveryResult> {
  try {
    const message = await getAlertContactMessage(admin, messageId);
    if (message.alert_sent_at) return { attempted: false, sent: true, configured: getLeadAlertStatus().configured, message: "This alert was already sent." };

    if (!process.env["RESEND_API_KEY"]) {
      const result = { attempted: false, sent: false, configured: false, message: "Email sending is not configured; alert skipped." };
      await recordContactAlertError(admin, messageId, result.message);
      return result;
    }

    const claimedAt = new Date().toISOString();
    const { data: claimed, error: claimError } = await admin.from("contact_messages")
      .update({ alert_sent_at: claimedAt, alert_last_error: null })
      .eq("id", messageId).is("alert_sent_at", null).select("id").maybeSingle();
    if (claimError) throw new Error(`Unable to claim contact alert delivery: ${claimError.message}`);
    if (!claimed) return { attempted: false, sent: true, configured: true, message: "This alert was already sent." };

    const recipients = await activeRecipients(admin);
    const configuration = leadAlertConfiguration();
    const rendered = renderContactMessageAlert(message, { publicSiteUrl: process.env["PUBLIC_SITE_URL"] });
    const response = await fetchWithTimeout("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env["RESEND_API_KEY"]}` },
      body: JSON.stringify({
        from: configuration.from,
        to: recipients,
        reply_to: message.email,
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        headers: { "X-Entity-Ref-ID": `${message.id}-contact` },
      }),
    });
    const responseText = await response.text();
    if (!response.ok) throw new Error(`Email provider rejected the alert [${response.status}]: ${responseText.slice(0, 600)}`);
    let providerMessageId: string | undefined;
    try {
      const parsed: unknown = JSON.parse(responseText);
      if (parsed && typeof parsed === "object" && typeof Reflect.get(parsed, "id") === "string") providerMessageId = Reflect.get(parsed, "id") as string;
    } catch {
      // A successful provider response without a JSON id is still accepted.
    }
    return {
      attempted: true,
      sent: true,
      configured: true,
      message: `Alert sent to ${recipients.length} recipient${recipients.length === 1 ? "" : "s"}.`,
      ...(providerMessageId ? { providerMessageId } : {}),
    };
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Email provider timed out after 8 seconds."
      : error instanceof Error ? error.message : "Unknown email delivery error.";
    console.error("Contact alert delivery failed", message);
    await recordContactAlertError(admin, messageId, message);
    return { attempted: true, sent: false, configured: getLeadAlertStatus().configured, message };
  }
}

export async function deliverContactMessageAlertAfterWrite(messageId: string): Promise<void> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await deliverContactMessageAlert(supabaseAdmin, messageId);
  } catch (error) {
    console.error("Contact alert hook failed", error instanceof Error ? error.message : "Unknown error");
  }
}
