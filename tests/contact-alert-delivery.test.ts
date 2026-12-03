import { beforeEach, describe, expect, test } from "bun:test";
import { deliverContactMessageAlert } from "../src/lib/lead-alerts.server";

const originalKey = process.env["RESEND_API_KEY"];
const message = {
  id: "ed24a790-07f0-4411-a19c-170e5419c982",
  created_at: "2026-12-03T14:00:00.000Z",
  name: "TEST",
  email: "contact.test@example.com",
  phone: "+18135550142",
  message: "Draft-only contact form test message.",
  sms_opt_in: false,
  is_test: true,
  alert_sent_at: null,
  alert_last_error: null,
};

beforeEach(() => {
  if (originalKey === undefined) delete process.env["RESEND_API_KEY"];
  else process.env["RESEND_API_KEY"] = originalKey;
});

describe("contact alert delivery", () => {
  test("an unset Resend key skips the provider and records a graceful status", async () => {
    delete process.env["RESEND_API_KEY"];
    const updates: Record<string, unknown>[] = [];
    const admin = {
      from(table: string) {
        if (table === "notification_recipients") throw new Error("Recipients should not be loaded while unconfigured");
        return {
          select: () => ({ eq: () => ({ single: async () => ({ data: message, error: null }) }) }),
          update: (value: Record<string, unknown>) => {
            updates.push(value);
            return { eq: async () => ({ error: null }) };
          },
        };
      },
    };
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => { throw new Error("The provider must not be contacted"); }) as typeof fetch;
    try {
      const result = await deliverContactMessageAlert(admin as never, message.id);
      expect(result).toMatchObject({ attempted: false, sent: false, configured: false });
      expect(updates).toEqual([{ alert_last_error: "Email sending is not configured; alert skipped." }]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
