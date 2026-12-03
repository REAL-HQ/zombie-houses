import type { SellerLead } from "./seller-lead-admin";
import { displayPhone, phoneDigits } from "./phone";

export type LeadAlertKind = "new" | "complete";
export type LeadAlertLead = Pick<SellerLead,
  | "id" | "created_at" | "completed_at" | "status" | "last_step"
  | "address" | "city" | "state" | "postcode" | "lat" | "lng"
  | "first_name" | "last_name" | "email" | "phone" | "timeline"
  | "is_owner" | "has_agent" | "property_type" | "bedrooms" | "bathrooms"
  | "pool" | "garage_spaces" | "carport_spaces" | "occupancy" | "condition"
  | "asking_price" | "best_cash_price" | "sell_reason" | "sell_reason_other"
  | "sms_opt_in" | "sms_consent_at" | "source" | "landing_page" | "referrer"
  | "utm_source" | "utm_medium" | "utm_campaign" | "utm_term" | "utm_content"
  | "gclid" | "fbclid" | "is_test"
>;

export const DEFAULT_PUBLIC_SITE_URL = "https://zombiehouses.com";
export const FALLBACK_ALERT_EMAIL = "dolmarcross@gmail.com";

const BRAND_RED = "#d91e3c";
const INK = "#262626";
const MUTED = "#686868";
const BORDER = "#e8e8e8";
const SOFT = "#f7f7f7";
const timelineLabels: Record<string, string> = {
  asap: "ASAP",
  "1_3_months": "1–3 months",
  "3_6_months": "3–6 months",
  "6_12_months": "6–12 months",
};

type Row = { label: string; value: string; href?: string };
type Section = { title: string; rows: Row[] };

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

function textValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function money(value: number | null): string {
  return value == null ? "—" : new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  }).format(value);
}

export function formatLeadAlertEt(value: string | null): string {
  if (!value) return "—";
  return `${new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  }).format(new Date(value))} ET`;
}

function siteUrl(options?: { publicSiteUrl?: string }): string {
  const candidate = options?.publicSiteUrl?.trim() || DEFAULT_PUBLIC_SITE_URL;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") return DEFAULT_PUBLIC_SITE_URL;
    return candidate.replace(/\/$/, "");
  } catch {
    return DEFAULT_PUBLIC_SITE_URL;
  }
}

export function leadAlertUrls(lead: Pick<LeadAlertLead, "id" | "address" | "lat" | "lng">, options?: { publicSiteUrl?: string }) {
  const base = siteUrl(options);
  const query = lead.lat != null && lead.lng != null ? `${lead.lat},${lead.lng}` : lead.address;
  return {
    crm: `${base}/admin/leads?lead=${encodeURIComponent(lead.id)}`,
    settings: `${base}/admin/settings`,
    maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
  };
}

function discount(lead: LeadAlertLead): string {
  if (lead.asking_price == null || lead.best_cash_price == null || lead.asking_price <= 0) return "—";
  const difference = lead.asking_price - lead.best_cash_price;
  const percentage = Math.abs(difference / lead.asking_price * 100).toFixed(1);
  return `${difference >= 0 ? "Discount" : "Premium"}: ${money(Math.abs(difference))} (${percentage}%)`;
}

function alertSections(lead: LeadAlertLead, kind: LeadAlertKind, mapsUrl: string): Section[] {
  const answers: Row[] = [
    { label: "Owner", value: textValue(lead.is_owner) },
    { label: "Working with an agent?", value: textValue(lead.has_agent) },
    { label: "Property type", value: textValue(lead.property_type) },
    { label: "Bedrooms", value: textValue(lead.bedrooms) },
    { label: "Bathrooms", value: textValue(lead.bathrooms) },
    { label: "Pool", value: textValue(lead.pool) },
    { label: "Garage spaces", value: textValue(lead.garage_spaces) },
    { label: "Carport spaces", value: textValue(lead.carport_spaces) },
    { label: "Occupancy", value: textValue(lead.occupancy) },
    { label: "Current property condition", value: textValue(lead.condition) },
    { label: "Asking price", value: money(lead.asking_price) },
    { label: "Best cash price", value: money(lead.best_cash_price) },
    { label: "Spread / discount", value: discount(lead) },
    { label: "Reason for selling", value: textValue(lead.sell_reason) },
  ];
  if (lead.sell_reason_other) answers.push({ label: "Reason — other details", value: lead.sell_reason_other });
  const attribution = ([
    ["Source", lead.source], ["Landing page", lead.landing_page], ["Referrer", lead.referrer],
    ["utm_source", lead.utm_source], ["utm_medium", lead.utm_medium], ["utm_campaign", lead.utm_campaign],
    ["utm_term", lead.utm_term], ["utm_content", lead.utm_content], ["gclid", lead.gclid], ["fbclid", lead.fbclid],
  ] as const).flatMap(([label, value]) => value ? [{ label: label as string, value }] : []);
  const submitted: Row[] = [{ label: "Started", value: formatLeadAlertEt(lead.created_at) }];
  if (kind === "complete") submitted.push({ label: "Completed", value: formatLeadAlertEt(lead.completed_at) });
  return [
    { title: "Contact", rows: [
      { label: "Name", value: `${lead.first_name} ${lead.last_name}`.trim() },
      { label: "Phone", value: displayPhone(lead.phone) || "—", href: `tel:+1${phoneDigits(lead.phone)}` },
      { label: "Email", value: lead.email, href: `mailto:${lead.email}` },
    ] },
    { title: "Property & timing", rows: [
      { label: "Address", value: lead.address, href: mapsUrl },
      { label: "Timeline", value: timelineLabels[lead.timeline ?? ""] ?? textValue(lead.timeline) },
      { label: "SMS opt-in", value: lead.sms_opt_in ? `Yes — consented ${formatLeadAlertEt(lead.sms_consent_at)}` : "No — do not text" },
    ] },
    { title: kind === "new" ? "Answers so far" : "Funnel answers", rows: answers },
    ...(attribution.length ? [{ title: "Source", rows: attribution }] : []),
    { title: "Submitted", rows: submitted },
  ];
}

function renderRows(rows: Row[]): string {
  return rows.map((row) => `<tr>
  <td style="padding:10px 0;border-bottom:1px solid ${BORDER};vertical-align:top;width:42%;font-size:13px;line-height:19px;color:${MUTED};">${escapeHtml(row.label)}</td>
  <td style="padding:10px 0 10px 14px;border-bottom:1px solid ${BORDER};vertical-align:top;font-size:14px;line-height:20px;color:${INK};font-weight:600;word-break:break-word;">${row.href ? `<a href="${escapeHtml(row.href)}" style="color:${BRAND_RED};text-decoration:underline;">${escapeHtml(row.value)}</a>` : escapeHtml(row.value)}</td>
</tr>`).join("");
}

function renderSection(section: Section): string {
  return `<tr><td style="padding:22px 24px 0;">
  <div style="font-size:11px;line-height:16px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:${MUTED};padding-bottom:7px;">${escapeHtml(section.title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">${renderRows(section.rows)}</table>
</td></tr>`;
}

function plainSections(sections: Section[]): string {
  return sections.map((section) => `\n${section.title.toUpperCase()}\n${section.rows.map((row) => `${row.label}: ${row.value}${row.href ? `\n  ${row.href}` : ""}`).join("\n")}`).join("\n");
}

export function renderLeadAlert(lead: LeadAlertLead, kind: LeadAlertKind, options?: { publicSiteUrl?: string }): { subject: string; html: string; text: string } {
  const name = `${lead.first_name} ${lead.last_name}`.trim() || "Unnamed seller";
  const statusLabel = lead.is_test ? "TEST" : kind === "complete" ? "COMPLETE" : "PARTIAL — ANSWERING QUESTIONS";
  const statusColor = lead.is_test ? "#666666" : kind === "complete" ? "#16804b" : "#a15c00";
  const statusBackground = lead.is_test ? "#eeeeee" : kind === "complete" ? "#e8f6ee" : "#fff3d9";
  const urls = leadAlertUrls(lead, options);
  const phone = `+1${phoneDigits(lead.phone)}`;
  const sections = alertSections(lead, kind, urls.maps);
  const subject = `${kind === "complete" ? "Lead Completed" : "New Zombie Houses Lead"}: ${name} - ${lead.address}`;
  const title = kind === "complete" ? "Seller lead completed" : "New seller lead";
  const preheader = `${statusLabel}: ${name} at ${lead.address}`;
  const action = (label: string, href: string) => `<a href="${escapeHtml(href)}" style="display:inline-block;background-color:${BRAND_RED};color:#ffffff;text-decoration:none;font-size:13px;line-height:18px;font-weight:800;padding:10px 17px;border-radius:7px;margin:0 5px 6px 0;">${label}</a>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#f1f1ef;font-family:Arial,Helvetica,sans-serif;color:${INK};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f1ef;"><tr><td align="center" style="padding:20px 8px;">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid ${BORDER};border-radius:12px;overflow:hidden;border-collapse:separate;">
<tr><td style="background-color:${INK};padding:20px 24px;">
  <div style="font-size:19px;line-height:24px;font-weight:900;letter-spacing:1.5px;color:#ffffff;"><span style="color:${BRAND_RED};">ZOMBIE</span> HOUSES</div>
  <div style="font-size:11px;line-height:16px;color:#cfcfcf;letter-spacing:1px;text-transform:uppercase;padding-top:4px;">Internal lead alert</div>
</td></tr>
<tr><td style="padding:24px 24px 16px;">
  <div style="display:inline-block;background-color:${statusBackground};color:${statusColor};font-size:11px;line-height:16px;font-weight:800;letter-spacing:.5px;padding:5px 9px;border-radius:999px;">${escapeHtml(statusLabel)}</div>
  <h1 style="font-size:25px;line-height:32px;margin:13px 0 4px;color:${INK};">${escapeHtml(name)}</h1>
  <p style="font-size:14px;line-height:21px;margin:0 0 14px;color:${MUTED};">${escapeHtml(title)} · ${escapeHtml(lead.address)}</p>
  <div>${action("Call", `tel:${phone}`)}${action("Text", `sms:${phone}`)}${action("Email", `mailto:${lead.email}`)}</div>
</td></tr>
${sections.map(renderSection).join("\n")}
<tr><td style="padding:24px;">
  <a href="${escapeHtml(urls.maps)}" style="color:${BRAND_RED};font-size:13px;line-height:20px;font-weight:700;text-decoration:underline;">Open property in Google Maps</a>
  <div style="padding-top:18px;"><a href="${escapeHtml(urls.crm)}" style="display:block;background-color:${BRAND_RED};color:#ffffff;text-align:center;text-decoration:none;font-size:16px;line-height:22px;font-weight:800;padding:14px 20px;border-radius:8px;">View in CRM</a></div>
</td></tr>
<tr><td style="padding:18px 24px;background-color:${SOFT};border-top:1px solid ${BORDER};font-size:11px;line-height:17px;color:${MUTED};">
  Internal lead alert — contains personal information. Do not forward.<br>
  <a href="${escapeHtml(urls.settings)}" style="color:${MUTED};text-decoration:underline;">Manage recipients</a>
</td></tr>
</table></td></tr></table></body></html>`;
  const text = `${subject}\n${statusLabel}\n\nCall: tel:${phone}\nText: sms:${phone}\nEmail: mailto:${lead.email}${plainSections(sections)}\n\nGoogle Maps: ${urls.maps}\nView in CRM: ${urls.crm}\n\nInternal lead alert — contains personal information. Do not forward.\nManage recipients: ${urls.settings}`;
  return { subject, html, text };
}
