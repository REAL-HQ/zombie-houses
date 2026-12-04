import { describe, it, expect } from "bun:test";
const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
const base = "http://127.0.0.1:8001";
const tables = [
  "seller_lead_activities",
  "seller_lead_tasks",
  "crm_goals",
  "admin_notification_reads",
];
const integration = key && publicKey ? describe : describe.skip;
integration("Draft CRM Security And Trigger Integration", () => {
  it("denies anonymous reads and writes on all four private tables", async () => {
    if (!publicKey) throw new Error("Missing Local Public Key");
    for (const table of tables) {
      const headers = { apikey: publicKey, "Content-Type": "application/json" };
      const read = await fetch(`${base}/rest/v1/${table}?select=*`, { headers });
      expect(read.status).toBe(401);
      const write = await fetch(`${base}/rest/v1/${table}`, {
        method: "POST",
        headers,
        body: JSON.stringify({}),
      });
      expect(write.status).toBe(401);
    }
  });
  it("non-admin cannot read or insert private rows", async () => {
    if (!key || !publicKey) throw new Error("Missing Local Keys");
    const adminHeaders = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    };
    const email = `test.crm-security-${crypto.randomUUID()}@example.com`;
    const password = crypto.randomUUID();
    const create = await fetch(`${base}/auth/v1/admin/users`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    expect(create.status).toBe(200);
    const user = (await create.json()) as { id: string };
    try {
      const login = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: publicKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      expect(login.status).toBe(200);
      const session = (await login.json()) as { access_token: string };
      const headers = {
        apikey: publicKey,
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      };
      for (const table of tables) {
        const read = await fetch(`${base}/rest/v1/${table}?select=*`, { headers });
        expect(read.status).toBe(200);
        expect(await read.json()).toEqual([]);
      }
      for (const table of tables) {
        const payload =
          table === "crm_goals"
            ? { id: "default" }
            : table === "admin_notification_reads"
              ? { user_id: user.id, lead_id: "cb000000-0000-4000-8000-000000000001" }
              : table === "seller_lead_tasks"
                ? { lead_id: "cb000000-0000-4000-8000-000000000001", title: "Should Be Denied" }
                : {
                    lead_id: "cb000000-0000-4000-8000-000000000001",
                    type: "note",
                    body: "Should Be Denied",
                  };
        const write = await fetch(`${base}/rest/v1/${table}`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });
        expect(write.status).toBe(403);
      }
    } finally {
      const cleanup = await fetch(`${base}/auth/v1/admin/users/${user.id}`, {
        method: "DELETE",
        headers: adminHeaders,
      });
      expect(cleanup.status).toBe(200);
    }
  });
  it("logs actual stage changes and never logs a no-op stage update", async () => {
    if (!key) throw new Error("Missing Local Service Key");
    const headers = {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    };
    const id = "cb000000-0000-4000-8000-000000000010";
    const get = await fetch(`${base}/rest/v1/seller_leads?id=eq.${id}&select=stage,is_test`, {
      headers,
    });
    const [lead] = (await get.json()) as { stage: string; is_test: boolean }[];
    if (!lead?.is_test) throw new Error("Required TEST Seed Lead Is Missing");
    const count = async () => {
      const r = await fetch(
        `${base}/rest/v1/seller_lead_activities?lead_id=eq.${id}&type=eq.stage_change&select=from_stage,to_stage`,
        { headers },
      );
      expect(r.status).toBe(200);
      return (await r.json()) as { from_stage: string; to_stage: string }[];
    };
    const before = await count();
    const next = lead.stage === "contacted" ? "new" : "contacted";
    try {
      const patch = await fetch(`${base}/rest/v1/seller_leads?id=eq.${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ stage: next }),
      });
      expect(patch.status).toBe(204);
      const after = await count();
      expect(after.length).toBe(before.length + 1);
      expect(after.some((a) => a.from_stage === lead.stage && a.to_stage === next)).toBe(true);
      await fetch(`${base}/rest/v1/seller_leads?id=eq.${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ stage: next }),
      });
      expect((await count()).length).toBe(after.length);
    } finally {
      const restore = await fetch(`${base}/rest/v1/seller_leads?id=eq.${id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ stage: lead.stage }),
      });
      expect(restore.status).toBe(204);
    }
  });
});
