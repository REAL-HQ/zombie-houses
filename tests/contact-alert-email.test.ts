import { describe, expect, test } from "bun:test";
import { contactAlertUrls, renderContactMessageAlert } from "../src/lib/contact-alert-email";

const message = {
  id: "ed24a790-07f0-4411-a19c-170e5419c982",
  created_at: "2026-12-03T14:00:00.000Z",
  name: "TEST",
  email: "contact.test@example.com",
  phone: "+18135550142",
  message: "Draft-only test <message> & details.",
  sms_opt_in: true,
  is_test: true,
};

describe("contact message alert email", () => {
  test("uses the exact subject and includes the brand, TEST badge, and CRM controls", () => {
    const result = renderContactMessageAlert(message);
    expect(result.subject).toBe("New Contact Message: TEST");
    expect(result.html).toContain("ZOMBIE</span> HOUSES");
    expect(result.html).toContain(">TEST</div>");
    expect(result.html).toContain("View in CRM");
    expect(result.html).toContain("Manage recipients");
    expect(result.html).toContain("Internal lead alert — contains personal information. Do not forward.");
  });
  test("includes all contact details, SMS status, and deep-links to the message", () => {
    const result = renderContactMessageAlert(message);
    expect(result.html).toContain("(813) 555-0142");
    expect(result.html).toContain("Yes — consent recorded");
    expect(result.html).toContain("Draft-only test &lt;message&gt; &amp; details.");
    expect(result.html).not.toContain("Draft-only test <message>");
    expect(result.text).toContain("Draft-only test <message> & details.");
    expect(contactAlertUrls(message).crm).toBe(`https://zombiehouses.com/admin/messages?id=${message.id}`);
  });
});
