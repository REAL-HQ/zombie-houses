import { describe, expect, it } from "vitest";
import { filterSellerLeads, consentRecord, DEFAULT_LEAD_FILTERS, type SellerLead } from "@/lib/seller-lead-admin";

const baseLead = {
  id: "lead-1", created_at: new Date().toISOString(), updated_at: new Date().toISOString(), stage_changed_at: new Date().toISOString(),
  status: "complete", stage: "new", last_step: 12, completed_at: new Date().toISOString(), address: "123 Main St", address_line1: "123 Main St",
  city: "Tampa", state: "FL", postcode: "33601", county: "Hillsborough", lat: 27.95, lng: -82.45, address_provider: "photon", address_place_id: "1",
  address_confirmed: true, first_name: "Test", last_name: "Seller", email: "seller@example.com", phone: "+18135550142", timeline: "asap",
  is_owner: true, has_agent: false, property_type: "Single Family", bedrooms: 3, bathrooms: 2, pool: "No", garage_spaces: 1, carport_spaces: 0,
  occupancy: "Vacant", condition: "Fair", asking_price: 150000, best_cash_price: 120000, sell_reason: "Other", sell_reason_other: null,
  answers: {}, sms_opt_in: true, sms_consent_at: new Date().toISOString(), sms_consent_text: "Exact SMS consent", sms_consent_ip: "192.0.2.1",
  sms_consent_user_agent: "Test Browser", sms_consent_page_url: "https://example.com/sell/details", submit_consent_text: "Exact submit consent",
  consent_version: "2026-12-03.v1", consent_ip: "192.0.2.1", consent_user_agent: "Test Browser", consent_page_url: "https://example.com/sell/details",
  consent_at: new Date().toISOString(), source: "sell_funnel", landing_page: "https://example.com/sell", referrer: null,
  utm_source: "google", utm_medium: "cpc", utm_campaign: "seller", utm_term: null, utm_content: null, gclid: null, fbclid: null,
  owner_notes: null, assigned_to: null, is_test: true,
  arv: null, offer_amount: null, square_feet: null, next_follow_up_at: null, last_contacted_at: null,
  alert_new_sent_at: null, alert_complete_sent_at: null, alert_last_error: null,
} satisfies SellerLead;

describe("seller lead CRM filters", () => {
  it("hides TEST leads by default", () => {
    expect(filterSellerLeads([baseLead], DEFAULT_LEAD_FILTERS)).toHaveLength(0);
  });

  it("shows TEST leads when explicitly enabled", () => {
    expect(filterSellerLeads([baseLead], { ...DEFAULT_LEAD_FILTERS, showTest: true })).toHaveLength(1);
  });

  it("filters SMS non-consent separately from opted-in leads", () => {
    expect(filterSellerLeads([baseLead], { ...DEFAULT_LEAD_FILTERS, showTest: true, sms: "no" })).toHaveLength(0);
    expect(filterSellerLeads([{ ...baseLead, sms_opt_in: false }], { ...DEFAULT_LEAD_FILTERS, showTest: true, sms: "no" })).toHaveLength(1);
  });

  it("matches the new timeline values and rejects other timelines", () => {
    const filters = { ...DEFAULT_LEAD_FILTERS, showTest: true, timeline: "1_month" as const };
    expect(filterSellerLeads([{ ...baseLead, timeline: "1_month" }], filters)).toHaveLength(1);
    expect(filterSellerLeads([{ ...baseLead, timeline: "3_months" }], filters)).toHaveLength(0);
  });

  it("matches legacy rows through the canonical timeline alias", () => {
    expect(filterSellerLeads([{ ...baseLead, timeline: "3_6_months" }], { ...DEFAULT_LEAD_FILTERS, showTest: true, timeline: "3_months" })).toHaveLength(1);
  });
});

describe("consent evidence", () => {
  it("copies the exact stored SMS and form consent text", () => {
    const record = consentRecord(baseLead);
    expect(record.sms_consent.exact_text).toBe("Exact SMS consent");
    expect(record.form_submission_consent.exact_text).toBe("Exact submit consent");
    expect(record.sms_consent.ip).toBe("192.0.2.1");
  });
});
