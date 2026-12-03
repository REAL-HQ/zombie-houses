import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { CONSENT_VERSION, SMS_CONSENT_DISCLOSURE, SMS_CONSENT_LABEL } from "./sell-funnel-consent";
import { CONTACT_MESSAGE_GENERIC_ERROR, contactMessageSchema, isTestContactMessage } from "./contact-message";
import { normalizeSellerPhone } from "./seller-funnel";

function requestMetadata() {
  const forwarded = getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = (getRequestHeader("cf-connecting-ip") || forwarded || getRequestHeader("x-real-ip") || "").slice(0, 200) || null;
  const userAgent = (getRequestHeader("user-agent") || "").slice(0, 1000) || null;
  return { ip, userAgent };
}

export const submitContactMessage = createServerFn({ method: "POST" })
  .inputValidator((input) => contactMessageSchema.parse(input))
  .handler(async ({ data }) => {
    if (JSON.stringify(data).length > 12_000) throw new Error(CONTACT_MESSAGE_GENERIC_ERROR);

    const phone = data.phone ? normalizeSellerPhone(data.phone) : null;
    const smsOptIn = Boolean(phone && data.sms_opt_in);
    if (data.sms_opt_in && !smsOptIn) throw new Error(CONTACT_MESSAGE_GENERIC_ERROR);

    const { ip, userAgent } = requestMetadata();
    const now = new Date().toISOString();
    const insert: Database["public"]["Tables"]["contact_messages"]["Insert"] = {
      name: data.name,
      email: data.email.toLowerCase(),
      phone,
      message: data.message,
      sms_opt_in: smsOptIn,
      sms_consent_at: smsOptIn ? now : null,
      sms_consent_text: smsOptIn ? `${SMS_CONSENT_LABEL}\n${SMS_CONSENT_DISCLOSURE}` : null,
      sms_consent_ip: smsOptIn ? ip : null,
      sms_consent_user_agent: smsOptIn ? userAgent : null,
      sms_consent_page_url: smsOptIn ? data.page_url : null,
      consent_version: CONSENT_VERSION,
      consent_ip: ip,
      consent_user_agent: userAgent,
      consent_page_url: data.page_url,
      consent_at: now,
      source: "contact_page",
      is_test: isTestContactMessage(data.name, data.email),
    };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: message, error } = await supabaseAdmin.from("contact_messages").insert(insert).select("id").single();
    if (error) {
      console.error("Contact message creation failed", error.message);
      throw new Error(CONTACT_MESSAGE_GENERIC_ERROR);
    }

    const { deliverContactMessageAlertAfterWrite } = await import("./lead-alerts.server");
    void deliverContactMessageAlertAfterWrite(message.id);
    return { id: message.id };
  });
