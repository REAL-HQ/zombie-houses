import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SELLER_LEAD_COLUMNS, type SellerLead } from "@/lib/seller-lead-admin";
import type { PipelineStageId } from "@/lib/pipeline-config";

export function useSellerLeads() {
  const [leads, setLeads] = useState<SellerLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const mounted = useRef(true);

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    const { data, error: queryError } = await supabase
      .from("seller_leads")
      .select(SELLER_LEAD_COLUMNS)
      .order("created_at", { ascending: false });
    if (!mounted.current) return;
    if (queryError) {
      setError(queryError.message);
      if (!quiet) toast.error("Unable to load seller leads");
    } else {
      setLeads((data ?? []) as unknown as SellerLead[]);
      setError("");
    }
    if (!quiet) setLoading(false);
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const channel = supabase
      .channel("admin-seller-leads")
      .on("postgres_changes", { event: "*", schema: "public", table: "seller_leads" }, () => void refresh(true))
      .subscribe();
    const interval = window.setInterval(() => void refresh(true), 30_000);
    return () => {
      mounted.current = false;
      window.clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  const updateStage = useCallback(async (id: string, stage: PipelineStageId) => {
    const previous = leads;
    const stageChangedAt = new Date().toISOString();
    setLeads((current) => current.map((lead) => lead.id === id ? { ...lead, stage, stage_changed_at: stageChangedAt } : lead));
    const { error: updateError } = await supabase
      .from("seller_leads")
      .update({ stage, stage_changed_at: stageChangedAt })
      .eq("id", id);
    if (updateError) {
      setLeads(previous);
      toast.error("Stage update failed; the lead was restored");
      throw updateError;
    }
    return stageChangedAt;
  }, [leads]);

  const updateNotes = useCallback(async (id: string, ownerNotes: string) => {
    const { error: updateError } = await supabase
      .from("seller_leads")
      .update({ owner_notes: ownerNotes })
      .eq("id", id);
    if (updateError) {
      toast.error("Unable to save notes");
      throw updateError;
    }
    setLeads((current) => current.map((lead) => lead.id === id ? { ...lead, owner_notes: ownerNotes } : lead));
    toast.success("Saved");
  }, []);

  const deleteLead = useCallback(async (id: string) => {
    const { error: deleteError } = await supabase.from("seller_leads").delete().eq("id", id);
    if (deleteError) {
      toast.error("Unable to delete lead");
      throw deleteError;
    }
    setLeads((current) => current.filter((lead) => lead.id !== id));
    toast.success("Lead deleted");
  }, []);

  return { leads, loading, error, refresh, updateStage, updateNotes, deleteLead };
}
