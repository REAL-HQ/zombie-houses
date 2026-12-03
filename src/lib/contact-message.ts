import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { normalizeSellerPhone } from "./seller-funnel";

export const CONTACT_MESSAGE_GENERIC_ERROR = "We couldn't send your message. Please try again.";

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Name must be 120 characters or fewer."),
  email: z.string().trim().email("Enter a valid email address.").max(254, "Email must be 254 characters or fewer."),
  phone: z.string().trim().max(40, "Enter a valid 10-digit US phone number.").refine(
    (value) => value.length === 0 || normalizeSellerPhone(value) !== null,
    "Enter a valid 10-digit US phone number.",
  ),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(4000, "Message must be 4,000 characters or fewer."),
  sms_opt_in: z.boolean(),
  page_url: z.string().trim().url("Invalid page URL.").max(2000),
  company: z.string().max(200),
}).strict().superRefine((data, context) => {
  if (data.company.length > 0) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["company"], message: CONTACT_MESSAGE_GENERIC_ERROR });
  }
  if (data.sms_opt_in && normalizeSellerPhone(data.phone) === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["sms_opt_in"], message: "Add a valid phone number to opt in to SMS messages." });
  }
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
export type ContactMessage = Database["public"]["Tables"]["contact_messages"]["Row"];

export const CONTACT_MESSAGE_COLUMNS = `
  id, created_at, name, email, phone, message, sms_opt_in,
  sms_consent_at, sms_consent_text, sms_consent_ip, sms_consent_user_agent,
  sms_consent_page_url, consent_version, consent_ip, consent_user_agent,
  consent_page_url, consent_at, source, is_test, alert_sent_at, alert_last_error
`;

export function isTestContactMessage(name: string, email: string): boolean {
  return name.trim().toUpperCase() === "TEST" || email.trim().toLowerCase().endsWith("@example.com");
}
