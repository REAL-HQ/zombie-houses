import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { manualLeadSchema } from "./crm";
import { normalizeSellerPhone } from "./seller-funnel";
export const createManualLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => manualLeadSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !admin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const bytes = new TextEncoder().encode(crypto.randomUUID() + crypto.randomUUID());
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    const { data: lead, error } = await supabaseAdmin
      .from("seller_leads")
      .insert({
        ...data,
        phone: data.phone ? (normalizeSellerPhone(data.phone) ?? "") : "",
        source: "manual",
        status: "complete",
        stage: "new",
        completed_at: new Date().toISOString(),
        lead_token_hash: hash,
        sms_opt_in: false,
        is_test:
          /^TEST$/i.test(data.first_name) || data.email.toLowerCase().endsWith("@example.com"),
      })
      .select("id,is_test")
      .single();
    if (error || !lead) throw new Error("Unable To Add Lead. Please Try Again.");
    return { id: lead.id, is_test: lead.is_test };
  });
