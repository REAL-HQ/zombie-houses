import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSellerLeads } from "@/hooks/use-seller-leads";
import type { Database } from "@/integrations/supabase/types";
export type Activity = Database["public"]["Tables"]["seller_lead_activities"]["Row"];
export type Task = Database["public"]["Tables"]["seller_lead_tasks"]["Row"];
export type Goals = Database["public"]["Tables"]["crm_goals"]["Row"];
const Context = createContext<
  | (ReturnType<typeof useSellerLeads> & {
      tasks: Task[];
      activities: Activity[];
      goals: Goals | null;
      reads: string[];
      userId: string;
      refreshCrm: () => Promise<void>;
      crmError: string;
      markRead: (ids: string[]) => Promise<void>;
      addOpen: boolean;
      setAddOpen: (value: boolean) => void;
    })
  | null
>(null);
export function CrmProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const store = useSellerLeads();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [goals, setGoals] = useState<Goals | null>(null);
  const [reads, setReads] = useState<string[]>([]);
  const [crmError, setCrmError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const refreshCrm = useCallback(async () => {
    const [t, a, g, r] = await Promise.all([
      supabase.from("seller_lead_tasks").select("*"),
      supabase.from("seller_lead_activities").select("*").order("created_at", { ascending: false }),
      supabase.from("crm_goals").select("*").eq("id", "default").maybeSingle(),
      supabase.from("admin_notification_reads").select("lead_id").eq("user_id", userId),
    ]);
    const error = t.error || a.error || g.error || r.error;
    setCrmError(error ? "Unable To Load CRM Details. Please Refresh." : "");
    if (!error) {
      setTasks(t.data ?? []);
      setActivities(a.data ?? []);
      setGoals(g.data);
      setReads((r.data ?? []).map((v) => v.lead_id));
    }
  }, [userId]);
  useEffect(() => {
    void refreshCrm();
    const timer = window.setInterval(() => void refreshCrm(), 30000);
    return () => window.clearInterval(timer);
  }, [refreshCrm]);
  async function markRead(ids: string[]) {
    if (!ids.length) return;
    const { error } = await supabase
      .from("admin_notification_reads")
      .upsert(
        ids.map((lead_id) => ({ lead_id, user_id: userId, read_at: new Date().toISOString() })),
      );
    if (error) {
      setCrmError("Unable To Mark Notifications Read");
      return;
    }
    setReads((current) => Array.from(new Set([...current, ...ids])));
  }
  return (
    <Context.Provider
      value={{
        ...store,
        tasks,
        activities,
        goals,
        reads,
        userId,
        refreshCrm,
        crmError,
        markRead,
        addOpen,
        setAddOpen,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useCrm() {
  const context = useContext(Context);
  if (!context) throw new Error("CRM Requires Admin Access");
  return context;
}
