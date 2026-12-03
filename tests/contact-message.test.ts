import { describe, expect, test } from "bun:test";
import { contactMessageSchema, isTestContactMessage } from "../src/lib/contact-message";

const validMessage = {
  name: "Dolmar Cross",
  email: "dolmar@example.org",
  phone: "",
  message: "I would like to discuss a property in Tampa.",
  sms_opt_in: false,
  page_url: "https://zombiehouses.com/contact",
  company: "",
};

describe("contact message validation", () => {
  test("accepts required fields with no optional phone", () => {
    expect(contactMessageSchema.parse(validMessage)).toMatchObject({ phone: "", sms_opt_in: false });
  });
  test("requires a name and a meaningful message", () => {
    expect(contactMessageSchema.safeParse({ ...validMessage, name: " " }).success).toBe(false);
    expect(contactMessageSchema.safeParse({ ...validMessage, message: "Too short" }).success).toBe(false);
    expect(contactMessageSchema.safeParse({ ...validMessage, message: "x".repeat(4001) }).success).toBe(false);
  });
  test("rejects an invalid email", () => {
    expect(contactMessageSchema.safeParse({ ...validMessage, email: "not-an-email" }).success).toBe(false);
  });
  test("accepts a valid optional US phone and rejects an invalid one", () => {
    expect(contactMessageSchema.safeParse({ ...validMessage, phone: "(813) 555-0142" }).success).toBe(true);
    expect(contactMessageSchema.safeParse({ ...validMessage, phone: "12345" }).success).toBe(false);
  });
  test("SMS opt-in is invalid without a phone", () => {
    expect(contactMessageSchema.safeParse({ ...validMessage, sms_opt_in: true }).success).toBe(false);
  });
  test("honeypot input is rejected before the insert stage", () => {
    let insertCalled = false;
    const parsed = contactMessageSchema.safeParse({ ...validMessage, company: "Spammy SEO Services" });
    if (parsed.success) insertCalled = true;
    expect(parsed.success).toBe(false);
    expect(insertCalled).toBe(false);
  });
});

describe("contact TEST detection", () => {
  test("matches TEST names case-insensitively", () => {
    expect(isTestContactMessage(" test ", "person@example.org")).toBe(true);
  });
  test("matches example.com inboxes and excludes ordinary contacts", () => {
    expect(isTestContactMessage("Contact QA", "contact.test@example.com")).toBe(true);
    expect(isTestContactMessage("Dolmar Cross", "dolmar@example.org")).toBe(false);
  });
});
