import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Check, Plus, Phone, MessageSquare, Mail, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { useCrm } from "@/components/admin/crm/CrmProvider";
import { ScoreBadge } from "@/components/admin/crm/CrmWidgets";
import { ContactActions } from "@/components/admin/crm/CrmLeadTable";
import { supabase } from "@/integrations/supabase/client";
import { adminHead } from "@/lib/crm";
import { PIPELINE_STAGES, getPipelineStage } from "@/lib/pipeline-config";
import { formatEt, leadFullName } from "@/lib/seller-lead-admin";
import { sellerTimelineLabel } from "@/lib/seller-funnel";
export const Route = createFileRoute("/admin/leads/$leadId")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { test?: number } =>
    s["test"] === 1 || s["test"] === "1" ? { test: 1 } : {},
  head: () => adminHead("Lead Details", "Seller Submission, Deal Values, Tasks And Activity."),
  component: LeadDetails,
});
const labels: Record<string, string> = {
  address: "Full Address",
  address_line1: "Street Address",
  city: "City",
  state: "State",
  postcode: "ZIP",
  county: "County",
  address_confirmed: "Address Confirmed",
  lat: "Latitude",
  lng: "Longitude",
  address_provider: "Address Provider",
  address_place_id: "Address Place ID",
  first_name: "First Name",
  last_name: "Last Name",
  email: "Email",
  phone: "Phone",
  timeline: "Selling Timeline",
  is_owner: "Property Owner?",
  has_agent: "Working With An Agent?",
  property_type: "Property Type",
  bedrooms: "Bedrooms",
  bathrooms: "Bathrooms",
  pool: "Pool",
  garage_spaces: "Garage Spaces",
  carport_spaces: "Carport Spaces",
  occupancy: "Occupancy",
  condition: "Property Condition",
  asking_price: "Asking Price",
  best_cash_price: "Best Cash Price",
  sell_reason: "Reason For Selling",
  sell_reason_other: "Other Selling Reason",
  sms_opt_in: "SMS Opt-In",
  sms_consent_at: "SMS Consent Time",
  sms_consent_text: "Exact SMS Consent Text",
  sms_consent_ip: "SMS Consent IP",
  sms_consent_user_agent: "SMS Consent User Agent",
  sms_consent_page_url: "SMS Consent Page URL",
  submit_consent_text: "Exact Submission Consent Text",
  consent_version: "Consent Version",
  consent_at: "Submission Consent Time",
  consent_ip: "Submission Consent IP",
  consent_user_agent: "Submission User Agent",
  consent_page_url: "Submission Page URL",
  landing_page: "Landing Page",
  referrer: "Referrer",
  utm_source: "UTM Source",
  utm_medium: "UTM Medium",
  utm_campaign: "UTM Campaign",
  utm_term: "UTM Term",
  utm_content: "UTM Content",
  gclid: "Google Click ID",
  fbclid: "Facebook Click ID",
  last_step: "Last Funnel Step",
  completed_at: "Completed At",
};
const groups = [
  {
    title: "Address",
    keys: [
      "address",
      "address_line1",
      "city",
      "state",
      "postcode",
      "county",
      "address_confirmed",
      "lat",
      "lng",
      "address_provider",
      "address_place_id",
    ],
  },
  { title: "Contact", keys: ["first_name", "last_name", "email", "phone", "timeline"] },
  {
    title: "Property And Funnel Answers",
    keys: [
      "is_owner",
      "has_agent",
      "property_type",
      "bedrooms",
      "bathrooms",
      "pool",
      "garage_spaces",
      "carport_spaces",
      "occupancy",
      "condition",
      "asking_price",
      "best_cash_price",
      "sell_reason",
      "sell_reason_other",
    ],
  },
  {
    title: "SMS Consent Record",
    keys: [
      "sms_opt_in",
      "sms_consent_text",
      "sms_consent_at",
      "sms_consent_ip",
      "sms_consent_user_agent",
      "sms_consent_page_url",
    ],
  },
  {
    title: "Submission Consent Record",
    keys: [
      "submit_consent_text",
      "consent_version",
      "consent_at",
      "consent_ip",
      "consent_user_agent",
      "consent_page_url",
    ],
  },
  {
    title: "Attribution And Completion",
    keys: [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "gclid",
      "fbclid",
      "landing_page",
      "referrer",
      "last_step",
      "completed_at",
    ],
  },
];
function display(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}
function title(key: string) {
  return labels[key] ?? key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
function Panel({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card p-5">
      <h2 className="mb-4 text-lg">{heading}</h2>
      {children}
    </section>
  );
}
function LeadDetails() {
  const { leadId } = Route.useParams();
  const { test } = Route.useSearch();
  const {
    leads,
    loading,
    error,
    updateStage,
    deleteLead,
    refresh,
    tasks,
    activities,
    userId,
    refreshCrm,
    markRead,
    crmError,
  } = useCrm();
  const lead = leads.find((l) => l.id === leadId);
  const [deal, setDeal] = useState({
    arv: "",
    offer_amount: "",
    square_feet: "",
    next_follow_up_at: "",
    owner_notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (lead) {
      const local = (v: string | null) => {
        if (!v) return "";
        const d = new Date(v);
        return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      };
      setDeal({
        arv: lead.arv?.toString() ?? "",
        offer_amount: lead.offer_amount?.toString() ?? "",
        square_feet: lead.square_feet?.toString() ?? "",
        next_follow_up_at: local(lead.next_follow_up_at),
        owner_notes: lead.owner_notes ?? "",
      });
      void markRead([lead.id]);
    }
  }, [lead?.id]);
  async function save() {
    if (!lead) return;
    const arv = deal.arv ? Number(deal.arv) : null,
      offer = deal.offer_amount ? Number(deal.offer_amount) : null,
      sq = deal.square_feet ? Number(deal.square_feet) : null;
    if (
      [arv, offer, sq].some((n) => n !== null && (!Number.isFinite(n) || n < 0)) ||
      (sq !== null && !Number.isInteger(sq))
    ) {
      toast.error("Enter Valid Non-Negative Values");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("seller_leads")
      .update({
        arv,
        offer_amount: offer,
        square_feet: sq,
        next_follow_up_at: deal.next_follow_up_at
          ? new Date(deal.next_follow_up_at).toISOString()
          : null,
        owner_notes: deal.owner_notes,
      })
      .eq("id", lead.id);
    setSaving(false);
    if (error) toast.error("Unable To Save Deal");
    else {
      toast.success("Deal Saved");
      await Promise.all([refresh(true), refreshCrm()]);
    }
  }
  async function addTask() {
    if (!lead || !taskTitle.trim() || taskTitle.length > 300) return;
    setBusy(true);
    const { error } = await supabase
      .from("seller_lead_tasks")
      .insert({
        lead_id: lead.id,
        title: taskTitle.trim(),
        due_at: due ? new Date(due).toISOString() : null,
        created_by: userId,
      });
    setBusy(false);
    if (error) toast.error("Unable To Add Task");
    else {
      setTaskTitle("");
      setDue("");
      await refreshCrm();
    }
  }
  async function completeTask(id: string) {
    const { error } = await supabase
      .from("seller_lead_tasks")
      .update({ completed_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error("Unable To Complete Task");
    else await refreshCrm();
  }
  async function log(type: "note" | "call" | "text" | "email") {
    if (!lead || (type === "note" && !note.trim())) return;
    setBusy(true);
    const { error } = await supabase
      .from("seller_lead_activities")
      .insert({
        lead_id: lead.id,
        type,
        body: type === "note" ? note.trim() : `${title(type)} Logged`,
        created_by: userId,
      });
    if (error) {
      toast.error("Unable To Log Activity");
      setBusy(false);
      return;
    }
    if (type !== "note") {
      const { error } = await supabase
        .from("seller_leads")
        .update({ last_contacted_at: new Date().toISOString() })
        .eq("id", lead.id);
      if (error) toast.error("Activity Saved, But Contact Date Could Not Be Updated");
    }
    setNote("");
    setBusy(false);
    await Promise.all([refresh(true), refreshCrm()]);
  }
  if (loading) return <p className="p-10 text-muted-foreground">Loading Lead…</p>;
  if (error)
    return (
      <p role="alert" className="text-red">
        {error}
      </p>
    );
  if (!lead || (lead.is_test && test !== 1))
    return (
      <div className="p-12 text-center">
        <h1 className="text-xl">Lead Not Found</h1>
        <p className="mt-3 text-muted-foreground">
          The Lead May Have Been Removed Or Is Hidden By Your Test Filter.
        </p>
        <Link to="/admin/leads" className="mt-4 block text-red">
          Back To Leads
        </Link>
      </div>
    );
  const selectedTasks = tasks
    .filter((t) => t.lead_id === lead.id)
    .sort(
      (a, b) =>
        Number(Boolean(a.completed_at)) - Number(Boolean(b.completed_at)) ||
        Date.parse(a.due_at ?? a.created_at) - Date.parse(b.due_at ?? b.created_at),
    );
  const selectedActivity = activities.filter((a) => a.lead_id === lead.id);
  const data = lead as unknown as Record<string, unknown>;
  const answers =
    lead.answers && typeof lead.answers === "object" && !Array.isArray(lead.answers)
      ? Object.entries(lead.answers)
      : [];
  return (
    <div className="mx-auto max-w-[1650px]">
      <Link
        to="/admin/leads"
        search={{ test: test === 1 ? 1 : 0 }}
        className="text-xs text-muted-foreground hover:text-red"
      >
        ← All Leads
      </Link>
      <div className="my-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl md:text-3xl">
              {lead.address_line1 || lead.address}
            </h1>
            <ScoreBadge lead={lead} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {[lead.city, lead.state, lead.postcode].filter(Boolean).join(" ")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary">{lead.status === "complete" ? "Complete" : "Partial"}</Badge>
            {lead.is_test && <Badge variant="outline">TEST</Badge>}
            <Badge variant="outline">{lead.source || "—"}</Badge>
          </div>
          <p className="mt-3 text-[10px] text-muted-foreground">
            Created {formatEt(lead.created_at)} · Updated {formatEt(lead.updated_at)}
          </p>
        </div>
        <div className="space-y-3">
          <Select
            value={lead.stage}
            onValueChange={(v) => {
              const s = PIPELINE_STAGES.find((s) => s.id === v);
              if (s)
                void updateStage(lead.id, s.id)
                  .then(() => refreshCrm())
                  .catch(() => undefined);
            }}
          >
            <SelectTrigger className="w-48 bg-card" aria-label="Lead Stage">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PIPELINE_STAGES.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ContactActions lead={lead} labels />
        </div>
      </div>
      {crmError && (
        <p role="alert" className="mb-4 text-red">
          {crmError}
        </p>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,0.8fr)]">
        <Panel heading="Seller Submission">
          <p className="mb-4 text-sm font-semibold">{leadFullName(lead)}</p>
          {groups.map((g) => (
            <div key={g.title} className="mb-6 border-t pt-4">
              <h3 className="mb-3 text-sm">{g.title}</h3>
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                {g.keys.map((k) => (
                  <div key={k} className={k.endsWith("_text") ? "sm:col-span-2" : ""}>
                    <dt className="text-[10px] font-semibold text-muted-foreground">{title(k)}</dt>
                    <dd className="mt-1 break-words whitespace-pre-wrap text-xs">
                      {k === "timeline"
                        ? sellerTimelineLabel(lead.timeline)
                        : k.endsWith("_at")
                          ? formatEt(data[k] as string | null)
                          : display(data[k])}
                    </dd>
                  </div>
                ))}
              </dl>
              {g.title === "Address" && lead.lat != null && lead.lng != null && (
                <a
                  href={`https://www.google.com/maps?q=${lead.lat},${lead.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 block text-xs text-red"
                >
                  View Property Map ↗
                </a>
              )}
            </div>
          ))}
          <h3 className="mb-3 border-t pt-4 text-sm">Recorded Answer Details</h3>
          {answers.length ? (
            <dl className="space-y-4">
              {answers.map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs font-semibold">{title(key)}</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                    {display(value)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-xs text-muted-foreground">No Additional Answers</p>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel heading="Deal">
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["arv", "ARV"],
                  ["offer_amount", "Offer Amount"],
                  ["square_feet", "Square Feet"],
                  ["next_follow_up_at", "Next Follow-Up"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <Label htmlFor={`deal-${key}`} className="text-xs">
                    {label}
                  </Label>
                  <Input
                    id={`deal-${key}`}
                    className="mt-2"
                    type={key === "next_follow_up_at" ? "datetime-local" : "number"}
                    min={0}
                    value={deal[key]}
                    onChange={(e) => setDeal({ ...deal, [key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <Label htmlFor="deal-notes" className="mt-4 block text-xs">
              Owner Notes
            </Label>
            <Textarea
              id="deal-notes"
              className="mt-2"
              value={deal.owner_notes}
              maxLength={10000}
              onChange={(e) => setDeal({ ...deal, owner_notes: e.target.value })}
            />
            <Button className="mt-4" disabled={saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save Deal"}
            </Button>
          </Panel>
          <Panel heading="Tasks">
            <div className="space-y-3">
              {selectedTasks.length ? (
                selectedTasks.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-center gap-3 rounded-md border p-3 ${!t.completed_at && t.due_at && Date.parse(t.due_at) < Date.now() ? "border-red/30 bg-red/5" : ""}`}
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Complete ${t.title}`}
                      disabled={Boolean(t.completed_at)}
                      onClick={() => void completeTask(t.id)}
                    >
                      <Check
                        className={t.completed_at ? "text-crm-positive" : "text-muted-foreground"}
                      />
                    </Button>
                    <div>
                      <p
                        className={`text-xs ${t.completed_at ? "line-through text-muted-foreground" : ""}`}
                      >
                        {t.title}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {t.completed_at
                          ? "Completed"
                          : t.due_at
                            ? formatEt(t.due_at)
                            : "No Due Date"}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground">No Tasks Yet</p>
              )}
            </div>
            <div className="mt-4 space-y-2 border-t pt-4">
              <Input
                aria-label="Task Title"
                placeholder="Task Title"
                value={taskTitle}
                maxLength={300}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
              <Input
                aria-label="Task Due Date"
                type="datetime-local"
                value={due}
                onChange={(e) => setDue(e.target.value)}
              />
              <Button size="sm" disabled={busy || !taskTitle.trim()} onClick={() => void addTask()}>
                <Plus />
                Add Task
              </Button>
            </div>
          </Panel>
          <Panel heading="Activity">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { type: "call", icon: Phone },
                  { type: "text", icon: MessageSquare },
                  { type: "email", icon: Mail },
                ] as const
              ).map(({ type, icon: Icon }) => (
                <Button
                  key={type}
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void log(type)}
                >
                  <Icon className="h-3 w-3" />
                  Log {title(type)}
                </Button>
              ))}
            </div>
            <Textarea
              className="mt-4"
              aria-label="Activity Note"
              placeholder="Add A Note…"
              maxLength={4000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button
              size="sm"
              className="mt-2"
              disabled={busy || !note.trim()}
              onClick={() => void log("note")}
            >
              Add Note
            </Button>
            <ol className="mt-5 max-h-[520px] space-y-4 overflow-y-auto border-l pl-4">
              {selectedActivity.length ? (
                selectedActivity.map((a) => (
                  <li key={a.id}>
                    <p className="text-xs font-semibold">
                      {title(a.type)}
                      {a.type === "stage_change"
                        ? ` · ${getPipelineStage(a.from_stage ?? "new").label} → ${getPipelineStage(a.to_stage ?? "new").label}`
                        : ""}
                    </p>
                    {a.body && (
                      <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">
                        {a.body}
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {formatEt(a.created_at)}
                    </p>
                  </li>
                ))
              ) : (
                <li className="text-xs text-muted-foreground">No Recorded Activity</li>
              )}
            </ol>
          </Panel>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="text-red">
                <Trash2 />
                Delete Lead
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Lead?</AlertDialogTitle>
                <AlertDialogDescription>
                  The Lead, Tasks And Activities Will Be Permanently Removed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => void deleteLead(lead.id)}>
                  Delete Lead
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
