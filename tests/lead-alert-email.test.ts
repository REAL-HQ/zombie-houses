import { describe, expect, test } from "bun:test";
import { DEFAULT_PUBLIC_SITE_URL, formatLeadAlertEt, leadAlertUrls, renderLeadAlert, type LeadAlertLead } from "../src/lib/lead-alert-email";

const lead: LeadAlertLead = {
  id: "7fb90eab-8df3-4c91-afeb-f497afb01304",
  created_at: "2026-12-03T05:15:00.000Z",
  completed_at: "2026-12-03T05:20:00.000Z",
  status: "complete",
  last_step: 12,
  address: "1200 Bayshore Boulevard, Tampa, Florida 33606",
  city: "Tampa", state: "Florida", postcode: "33606", lat: 27.9415, lng: -82.4593,
  first_name: "TEST", last_name: "Lead", email: "seller@example.com", phone: "+18135550142",
  timeline: "asap", is_owner: true, has_agent: false, property_type: "Single Family",
  bedrooms: 3, bathrooms: 2.5, pool: "No", garage_spaces: 1, carport_spaces: 0,
  occupancy: "Owner occupied", condition: "Fair", asking_price: 100000, best_cash_price: 75000,
  sell_reason: "Other", sell_reason_other: "Relocation <urgent> & immediate",
  sms_opt_in: true, sms_consent_at: "2026-12-03T05:15:00.000Z", source: "sell_funnel",
  landing_page: "https://zombiehouses.com/sell", referrer: "https://google.com/",
  utm_source: "google", utm_medium: "cpc", utm_campaign: "seller", utm_term: null,
  utm_content: null, gclid: "click-1", fbclid: null, is_test: true,
};

describe("seller lead alert email", () => {
  test("new and completed subjects are distinct and identify the seller and property", () => {
    expect(renderLeadAlert(lead, "new").subject).toBe("New Zombie Houses Lead: TEST Lead - 1200 Bayshore Boulevard, Tampa, Florida 33606");
    expect(renderLeadAlert(lead, "complete").subject).toBe("Lead Completed: TEST Lead - 1200 Bayshore Boulevard, Tampa, Florida 33606");
  });
  test("contact actions are tap-ready and the phone is formatted", () => {
    const { html, text } = renderLeadAlert(lead, "complete");
    expect(html).toContain('href="tel:+18135550142"');
    expect(html).toContain('href="sms:+18135550142"');
    expect(html).toContain('href="mailto:seller@example.com"');
    expect(html).toContain("(813) 555-0142");
    expect(text).toContain("Phone: (813) 555-0142");
  });
  test("prices and their discount are calculated and formatted", () => {
    const { html } = renderLeadAlert(lead, "complete");
    expect(html).toContain("$100,000");
    expect(html).toContain("$75,000");
    expect(html).toContain("Discount: $25,000 (25.0%)");
  });
  test("property map prefers coordinates and CRM link preserves the lead id", () => {
    expect(leadAlertUrls(lead).maps).toBe("https://www.google.com/maps/search/?api=1&query=27.9415%2C-82.4593");
    expect(leadAlertUrls(lead).crm).toBe(`${DEFAULT_PUBLIC_SITE_URL}/admin/leads?lead=${lead.id}`);
  });
  test("SMS consent and Eastern submission times are explicit", () => {
    const { html } = renderLeadAlert(lead, "complete");
    expect(html).toContain("Yes — consented Dec 3, 2026, 12:15 AM ET");
    expect(html).toContain("Started");
    expect(html).toContain("Completed");
    expect(formatLeadAlertEt(lead.completed_at)).toBe("Dec 3, 2026, 12:20 AM ET");
  });
  test("a seller without SMS consent is marked do not text", () => {
    expect(renderLeadAlert({ ...lead, sms_opt_in: false, sms_consent_at: null }, "new").html).toContain("No — do not text");
  });
  test("partial alerts preserve known answers and use em dashes for unknown answers", () => {
    const partial = { ...lead, status: "partial", completed_at: null, is_test: false, asking_price: null, best_cash_price: null };
    const { html } = renderLeadAlert(partial, "new");
    expect(html).toContain("PARTIAL — ANSWERING QUESTIONS");
    expect(html).toContain("Answers so far");
    expect(html).toContain("Single Family");
    expect(html).toContain(">—</td>");
  });
  test("only non-empty attribution fields are included", () => {
    const { html } = renderLeadAlert(lead, "complete");
    expect(html).toContain("utm_source");
    expect(html).toContain("gclid");
    expect(html).not.toContain("utm_term");
    expect(html).not.toContain("fbclid");
  });
  test("dynamic seller content is escaped in HTML but retained in plain text", () => {
    const result = renderLeadAlert(lead, "complete");
    expect(result.html).toContain("Relocation &lt;urgent&gt; &amp; immediate");
    expect(result.html).not.toContain("Relocation <urgent>");
    expect(result.text).toContain("Relocation <urgent> & immediate");
  });
  test("email is internal and contains no marketing unsubscribe language", () => {
    const result = renderLeadAlert(lead, "complete");
    expect(result.html).toContain("Internal lead alert — contains personal information. Do not forward.");
    expect(result.html).toContain("Manage recipients");
    expect(result.html.toLowerCase()).not.toContain("unsubscribe");
  });
});
