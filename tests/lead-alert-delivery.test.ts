import { beforeEach, describe, expect, test } from "bun:test";
import { deliverLeadAlert, leadAlertConfiguration } from "../src/lib/lead-alerts.server";

const originalKey = process.env["RESEND_API_KEY"];
const lead = {
  id: "7fb90eab-8df3-4c91-afeb-f497afb01304", created_at: "2026-12-03T05:01:18Z", completed_at: "2026-12-03T05:01:23Z",
  status: "complete", last_step: 12, address: "1200 Bayshore Boulevard, Tampa, Florida 33606", city: "Tampa", state: "Florida", postcode: "33606", lat: 27.9415, lng: -82.4593,
  first_name: "TEST", last_name: "Lead", email: "test@example.com", phone: "+18135550142", timeline: "asap", is_owner: true, has_agent: false,
  property_type: "Single Family", bedrooms: 3, bathrooms: 2, pool: "No", garage_spaces: 1, carport_spaces: 0, occupancy: "Owner occupied", condition: "Fair",
  asking_price: 100000, best_cash_price: 75000, sell_reason: "Other", sell_reason_other: "QA", sms_opt_in: true, sms_consent_at: "2026-12-03T05:01:18Z",
  source: "sell_funnel", landing_page: null, referrer: null, utm_source: null, utm_medium: null, utm_campaign: null, utm_term: null, utm_content: null,
  gclid: null, fbclid: null, is_test: true, alert_new_sent_at: null, alert_complete_sent_at: null, alert_last_error: null,
};

function adminMock(overrides?: { sentAt?: string | null; recipients?: { email: string }[]; claimId?: string | null; isTest?: boolean }) {
  const updates: Record<string, unknown>[] = [];
  const admin = {
    from(table: string) {
      if (table === "notification_recipients") return {
        select: () => ({ eq: () => ({ order: async () => ({ data: overrides?.recipients ?? [], error: null }) }) }),
      };
      return {
        select: () => ({ eq: () => ({ single: async () => ({ data: { ...lead, is_test: overrides?.isTest ?? true, alert_complete_sent_at: overrides?.sentAt ?? null }, error: null }) }) }),
        update: (value: Record<string, unknown>) => {
          updates.push(value);
          return { eq: () => ({ is: () => ({ select: () => ({ maybeSingle: async () => ({ data: overrides?.claimId === null ? null : { id: lead.id }, error: null }) }) }) }) };
        },
      };
    },
  };
  return { admin: admin as never, updates };
}

beforeEach(() => {
  if (originalKey === undefined) delete process.env["RESEND_API_KEY"];
  else process.env["RESEND_API_KEY"] = originalKey;
});

describe("lead alert delivery safeguards", () => {
  test("the default sender is the Zombie Houses lead inbox", () => {
    const originalFrom = process.env["LEAD_ALERT_FROM"];
    delete process.env["LEAD_ALERT_FROM"];
    try {
      expect(leadAlertConfiguration().from).toBe("Zombie Houses Leads <leads@zombiehouses.com>");
    } finally {
      if (originalFrom === undefined) delete process.env["LEAD_ALERT_FROM"];
      else process.env["LEAD_ALERT_FROM"] = originalFrom;
    }
  });
  test("an already-sent completed alert is never sent twice", async () => {
    const { admin } = adminMock({ sentAt: "2026-12-03T05:02:00Z" });
    const result = await deliverLeadAlert(admin, lead.id, "complete");
    expect(result).toMatchObject({ attempted: false, sent: true, message: "This alert was already sent." });
  });
  test("an unconfigured provider skips sending and records a useful error", async () => {
    delete process.env["RESEND_API_KEY"];
    const { admin, updates } = adminMock();
    const result = await deliverLeadAlert(admin, lead.id, "complete");
    expect(result).toMatchObject({ attempted: false, sent: false, configured: false });
    expect(updates).toContainEqual({ alert_last_error: "Email sending is not configured; alert skipped." });
  });
  test("an empty active-recipient list falls back to Dolmar", async () => {
    const { admin } = adminMock({ recipients: [] });
    process.env["RESEND_API_KEY"] = "test-key-not-a-provider-credential";
    let sentBody = "";
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
      sentBody = String(init?.body ?? "");
      return new Response(JSON.stringify({ id: "provider-test-id" }), { status: 200 });
    }) as typeof fetch;
    try {
      const result = await deliverLeadAlert(admin, lead.id, "complete");
      expect(result).toMatchObject({ sent: true, providerMessageId: "provider-test-id" });
      expect(JSON.parse(sentBody).to).toEqual(["dolmarcross@gmail.com"]);
    } finally { globalThis.fetch = originalFetch; }
  });
  test("test sends reject non-TEST leads before contacting a provider", async () => {
    const { admin } = adminMock({ isTest: false });
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => { throw new Error("fetch must not run"); }) as typeof fetch;
    try {
      const result = await deliverLeadAlert(admin, lead.id, "complete", { test: true });
      expect(result).toMatchObject({ attempted: false, sent: false, message: "Test alerts can only be sent for TEST leads." });
    } finally { globalThis.fetch = originalFetch; }
  });
  test("an unconfigured TEST alert is skipped without contacting a provider", async () => {
    delete process.env["RESEND_API_KEY"];
    const { admin } = adminMock();
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => { throw new Error("fetch must not run"); }) as typeof fetch;
    try {
      const result = await deliverLeadAlert(admin, lead.id, "complete", { test: true });
      expect(result).toMatchObject({ attempted: false, sent: false, configured: false });
    } finally { globalThis.fetch = originalFetch; }
  });
  test("a competing delivery claim prevents a duplicate send", async () => {
    const { admin } = adminMock({ claimId: null });
    const result = await deliverLeadAlert(admin, lead.id, "complete");
    expect(result).toMatchObject({ attempted: false, sent: true, message: "This alert was already sent." });
  });
});
