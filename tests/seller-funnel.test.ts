import { describe, expect, test } from "bun:test";
import { CONSENT_VERSION, SMS_CONSENT_DISCLOSURE, SMS_CONSENT_LABEL, SUBMIT_CONSENT_LINE } from "../src/lib/sell-funnel-consent";
import { captureSellerAttribution, normalizeSellerTimeline, SELLER_TIMELINES, isTestSeller, normalizeSellerPhone, sellerAnswerPatchSchema, sellerContactSchema } from "../src/lib/seller-funnel";
import { equalSellerLeadHashes, generateSellerLeadToken, hashSellerLeadToken } from "../src/lib/seller-funnel-security.server";

describe("seller phone validation", () => {
  test("normalizes the fictional QA number to E.164", () => {
    expect(normalizeSellerPhone("(813) 555-0142")).toBe("+18135550142");
  });
  test("accepts a leading US country code", () => {
    expect(normalizeSellerPhone("+1 813 555 0142")).toBe("+18135550142");
  });
  test("rejects area codes and exchanges beginning with zero or one", () => {
    expect(normalizeSellerPhone("1135550142")).toBeNull();
    expect(normalizeSellerPhone("8131550142")).toBeNull();
    expect(normalizeSellerPhone("8130550142")).toBeNull();
  });
  test("rejects eleven digits without a leading country code", () => {
    expect(normalizeSellerPhone("28135550142")).toBeNull();
  });
});

describe("contact and answer validation", () => {
  test("SMS consent is not part of required contact validation", () => {
    const result = sellerContactSchema.safeParse({ address: "1200 Bayshore Blvd, Tampa, FL", first_name: "TEST", last_name: "Lead", email: "test.lead@example.com", phone: "(813) 555-0142", timeline: "asap" });
    expect(result.success).toBe(true);
  });
  test("answer patches reject privileged columns", () => {
    expect(sellerAnswerPatchSchema.safeParse({ status: "complete" }).success).toBe(false);
    expect(sellerAnswerPatchSchema.safeParse({ lead_token_hash: "attacker" }).success).toBe(false);
    expect(sellerAnswerPatchSchema.safeParse({ stage: "closed" }).success).toBe(false);
  });
  test("half bathrooms and unknown prices are valid answers", () => {
    expect(sellerAnswerPatchSchema.parse({ bathrooms: 2.5 }).bathrooms).toBe(2.5);
    expect(sellerAnswerPatchSchema.parse({ asking_price: null }).asking_price).toBeNull();
  });
  test("QA contact details automatically mark the lead as a test", () => {
    expect(isTestSeller("TEST", "Lead", "owner@zombiehouses.com")).toBe(true);
    expect(isTestSeller("Test", "Lead", "owner@zombiehouses.com")).toBe(true);
    expect(isTestSeller("Jane", "Doe", "jane@example.com")).toBe(true);
    expect(isTestSeller("Jane", "Doe", "jane@example.net")).toBe(false);
  });
});

describe("consent evidence", () => {
  test("uses the approved consent version and exact submit line", () => {
    expect(CONSENT_VERSION).toBe("2026-12-03-v1");
    expect(SUBMIT_CONSENT_LINE).toBe("By submitting, you agree to our Terms and Privacy Policy.");
  });
  test("SMS evidence includes optional program details and STOP/HELP", () => {
    expect(SMS_CONSENT_LABEL).toContain("property, cash offer, appointments, and closing updates");
    expect(SMS_CONSENT_DISCLOSURE).toContain("Reply STOP to opt out or HELP for help");
    expect(SMS_CONSENT_DISCLOSURE).toContain("Consent is not a condition of selling your home");
  });
});

describe("resume credential security", () => {
  test("generates a 32-byte token and stores only its SHA-256 hash", async () => {
    const token = generateSellerLeadToken();
    const hash = await hashSellerLeadToken(token);
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(token);
    expect(equalSellerLeadHashes(hash, await hashSellerLeadToken(token))).toBe(true);
    expect(equalSellerLeadHashes(hash, await hashSellerLeadToken(generateSellerLeadToken()))).toBe(false);
  });
});

describe("first-touch attribution", () => {
  test("captures campaign values once and preserves them on later visits", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    const first = captureSellerAttribution("?utm_source=google&gclid=click-1", "https://zombiehouses.com/sell", "https://google.com", storage);
    const second = captureSellerAttribution("?utm_source=facebook", "https://zombiehouses.com/sell", "https://facebook.com", storage);
    expect(first.utm_source).toBe("google");
    expect(first.gclid).toBe("click-1");
    expect(second).toEqual(first);
  });
});

 describe("canonical seller timelines", () => {
  const contact = { address: "1200 Bayshore Blvd", first_name: "TEST", last_name: "Timeline", email: "timeline@example.com", phone: "8135550142" };
  test("only the four approved timelines are canonical", () => {
    expect(SELLER_TIMELINES).toEqual(["asap", "1_month", "3_months", "6_months"]);
    for (const timeline of SELLER_TIMELINES) expect(sellerContactSchema.parse({ ...contact, timeline }).timeline).toBe(timeline);
    expect(sellerContactSchema.safeParse({ ...contact, timeline: "12_months" }).success).toBe(false);
    expect(normalizeSellerTimeline("12_months")).toBeNull();
  });
  test.each([["1_3_months", "1_month"], ["3_6_months", "3_months"], ["6_12_months", "6_months"]])("normalizes legacy %s to %s before persistence", (legacy, canonical) => {
    expect(normalizeSellerTimeline(legacy)).toBe(canonical);
    expect(sellerContactSchema.parse({ ...contact, timeline: legacy }).timeline).toBe(canonical);
  });
});
