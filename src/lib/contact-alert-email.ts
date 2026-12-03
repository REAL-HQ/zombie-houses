import type { ContactMessage } from "./contact-message";
import { DEFAULT_PUBLIC_SITE_URL, formatLeadAlertEt } from "./lead-alert-email";
import { displayPhone, phoneDigits } from "./phone";

export type ContactAlertMessage = Pick<ContactMessage,
  "id" | "created_at" | "name" | "email" | "phone" | "message" | "sms_opt_in" | "is_test"
>;

const BRAND_RED = "#d91e3c";
const INK = "#262626";
const MUTED = "#686868";
const BORDER = "#e8e8e8";
const SOFT = "#f7f7f7";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

function siteUrl(publicSiteUrl?: string): string {
  const candidate = publicSiteUrl?.trim() || DEFAULT_PUBLIC_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") return DEFAULT_PUBLIC_SITE_URL;
    return candidate.replace(/\/$/, "");
  } catch {
    return DEFAULT_PUBLIC_SITE_URL;
  }
}

export function contactAlertUrls(message: Pick<ContactAlertMessage, "id">, options?: { publicSiteUrl?: string }) {
  const base = siteUrl(options?.publicSiteUrl);
  return {
    crm: `${base}/admin/messages?id=${encodeURIComponent(message.id)}`,
    settings: `${base}/admin/settings`,
  };
}

function row(label: string, value: string, href?: string): string {
  return `<tr>
  <td style="padding:10px 0;border-bottom:1px solid ${BORDER};vertical-align:top;width:34%;font-size:13px;line-height:19px;color:${MUTED};">${escapeHtml(label)}</td>
  <td style="padding:10px 0 10px 14px;border-bottom:1px solid ${BORDER};vertical-align:top;font-size:14px;line-height:20px;color:${INK};font-weight:600;word-break:break-word;white-space:pre-wrap;">${href ? `<a href="${escapeHtml(href)}" style="color:${BRAND_RED};text-decoration:underline;">${escapeHtml(value)}</a>` : escapeHtml(value)}</td>
</tr>`;
}

export function renderContactMessageAlert(message: ContactAlertMessage, options?: { publicSiteUrl?: string }): { subject: string; html: string; text: string } {
  const subject = `New Contact Message: ${message.name}`;
  const urls = contactAlertUrls(message, options);
  const phone = message.phone ? `+1${phoneDigits(message.phone)}` : "";
  const statusLabel = message.is_test ? "TEST" : "NEW MESSAGE";
  const statusColor = message.is_test ? "#666666" : BRAND_RED;
  const statusBackground = message.is_test ? "#eeeeee" : "#fff0f2";
  const action = (label: string, href: string) => `<a href="${escapeHtml(href)}" style="display:inline-block;background-color:${BRAND_RED};color:#ffffff;text-decoration:none;font-size:13px;line-height:18px;font-weight:800;padding:10px 17px;border-radius:7px;margin:0 5px 6px 0;">${label}</a>`;
  const rows = [
    row("Name", message.name),
    row("Email", message.email, `mailto:${message.email}`),
    row("Phone", message.phone ? displayPhone(message.phone) : "—", phone ? `tel:${phone}` : undefined),
    row("Message", message.message),
    row("SMS opt-in", message.sms_opt_in ? "Yes — consent recorded" : "No — do not text"),
    row("Received", formatLeadAlertEt(message.created_at)),
  ].join("");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#f1f1ef;font-family:Arial,Helvetica,sans-serif;color:${INK};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(statusLabel)}: ${escapeHtml(message.name)} sent a contact message.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f1ef;"><tr><td align="center" style="padding:20px 8px;">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid ${BORDER};border-radius:12px;overflow:hidden;border-collapse:separate;">
<tr><td style="background-color:${INK};padding:20px 24px;">
  <div style="font-size:19px;line-height:24px;font-weight:900;letter-spacing:1.5px;color:#ffffff;"><span style="color:${BRAND_RED};">ZOMBIE</span> HOUSES</div>
  <div style="font-size:11px;line-height:16px;color:#cfcfcf;letter-spacing:1px;text-transform:uppercase;padding-top:4px;">Internal contact alert</div>
</td></tr>
<tr><td style="padding:24px 24px 16px;">
  <div style="display:inline-block;background-color:${statusBackground};color:${statusColor};font-size:11px;line-height:16px;font-weight:800;letter-spacing:.5px;padding:5px 9px;border-radius:999px;">${escapeHtml(statusLabel)}</div>
  <h1 style="font-size:25px;line-height:32px;margin:13px 0 4px;color:${INK};">${escapeHtml(message.name)}</h1>
  <p style="font-size:14px;line-height:21px;margin:0 0 14px;color:${MUTED};">New contact-page message · ${escapeHtml(formatLeadAlertEt(message.created_at))}</p>
  <div>${phone ? action("Call", `tel:${phone}`) : ""}${phone && message.sms_opt_in ? action("Text", `sms:${phone}`) : ""}${action("Email", `mailto:${message.email}`)}</div>
</td></tr>
<tr><td style="padding:8px 24px 0;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${rows}</table></td></tr>
<tr><td style="padding:24px;"><a href="${escapeHtml(urls.crm)}" style="display:block;background-color:${BRAND_RED};color:#ffffff;text-align:center;text-decoration:none;font-size:16px;line-height:22px;font-weight:800;padding:14px 20px;border-radius:8px;">View in CRM</a></td></tr>
<tr><td style="padding:18px 24px;background-color:${SOFT};border-top:1px solid ${BORDER};font-size:11px;line-height:17px;color:${MUTED};">
  Internal lead alert — contains personal information. Do not forward.<br>
  <a href="${escapeHtml(urls.settings)}" style="color:${MUTED};text-decoration:underline;">Manage recipients</a>
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${subject}\n${statusLabel}\n\nName: ${message.name}\nEmail: ${message.email}\nPhone: ${message.phone ? displayPhone(message.phone) : "—"}\nMessage: ${message.message}\nSMS opt-in: ${message.sms_opt_in ? "Yes — consent recorded" : "No — do not text"}\nReceived: ${formatLeadAlertEt(message.created_at)}\n\nView in CRM: ${urls.crm}\n\nInternal lead alert — contains personal information. Do not forward.\nManage recipients: ${urls.settings}`;
  return { subject, html, text };
}
