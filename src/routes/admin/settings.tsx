import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Eye, Loader2, Mail, Plus, Send, Trash2, XCircle } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { GoalsEditor } from "@/components/admin/crm/CrmWidgets";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { getLeadAlertConfiguration, sendTestLeadAlert } from "@/lib/lead-alerts.functions";
import { SELLER_LEAD_COLUMNS, leadFullName, type SellerLead } from "@/lib/seller-lead-admin";
import { renderLeadAlert } from "@/lib/lead-alert-email";

const recipientSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  label: z.string().trim().max(100),
});
type Recipient = { id: string; email: string; label: string | null; active: boolean };
type DeliveryStatus = { configured: boolean; provider: string };

export const Route = createFileRoute("/admin/settings")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Settings | Zombie Houses Back Office" },
      { name: "description", content: "Manage seller lead alert recipients and review alert delivery." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Settings | Zombie Houses Back Office" },
      { property: "og:description", content: "Internal lead notification settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [label, setLabel] = useState("");
  const [formError, setFormError] = useState("");
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState<DeliveryStatus>({ configured: false, provider: "resend" });
  const [testLead, setTestLead] = useState<SellerLead | null>(null);
  const [sending, setSending] = useState(false);
  const [previewKind, setPreviewKind] = useState<"new" | "complete">("complete");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data, error }, { data: latestTest }] = await Promise.all([
      supabase.from("notification_recipients").select("id,email,label,active").order("created_at", { ascending: true }),
      supabase.from("seller_leads").select(SELLER_LEAD_COLUMNS).eq("is_test", true).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (error) toast.error(error.message);
    else setRecipients(data ?? []);
    setTestLead((latestTest as unknown as SellerLead | null) ?? null);
    setLoading(false);
    try {
      const configuration = await getLeadAlertConfiguration();
      if (configuration && typeof configuration.configured === "boolean") setStatus(configuration);
    } catch {
      setStatus({ configured: false, provider: "resend" });
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!testLead || !iframeRef.current) return;
    const { html } = renderLeadAlert(testLead, previewKind);
    const document = iframeRef.current.contentDocument;
    document?.open();
    document?.write(html);
    document?.close();
  }, [testLead, previewKind]);

  async function addRecipient(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    const parsed = recipientSchema.safeParse({ email, label });
    if (!parsed.success) { setFormError(parsed.error.issues[0]?.message ?? "Check the recipient details."); return; }
    if (recipients.some((recipient) => recipient.email.toLowerCase() === parsed.data.email)) { setFormError("That email address is already in the list."); return; }
    setAdding(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("notification_recipients").insert({ email: parsed.data.email, label: parsed.data.label || null, created_by: user?.id ?? null });
    setAdding(false);
    if (error) { setFormError(error.message); return; }
    setEmail(""); setLabel("");
    toast.success("Recipient added");
    await load();
  }

  async function toggleRecipient(recipient: Recipient, active: boolean) {
    setRecipients((current) => current.map((item) => item.id === recipient.id ? { ...item, active } : item));
    const { error } = await supabase.from("notification_recipients").update({ active }).eq("id", recipient.id);
    if (error) { toast.error(error.message); setRecipients((current) => current.map((item) => item.id === recipient.id ? recipient : item)); }
  }

  async function removeRecipient(recipient: Recipient) {
    const { error } = await supabase.from("notification_recipients").delete().eq("id", recipient.id);
    if (error) { toast.error(error.message); return; }
    setRecipients((current) => current.filter((item) => item.id !== recipient.id));
    toast.success("Recipient removed");
  }

  async function sendTest() {
    if (!testLead) return;
    setSending(true);
    try {
      const result = await sendTestLeadAlert({ data: { leadId: testLead.id } });
      if (result.sent) toast.success(result.providerMessageId ? `Test alert sent · ${result.providerMessageId}` : "Test alert sent");
      else toast.error(result.message);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to send test alert"); }
    finally { setSending(false); }
  }

  const activeCount = recipients.filter((recipient) => recipient.active).length;
  const preview = testLead ? renderLeadAlert(testLead, previewKind) : null;

  return <div className="mx-auto max-w-6xl">
    <PageHeader title="Settings" description="Manage seller lead alerts and delivery preferences" />
    <section className="mb-6 max-w-2xl rounded-lg border bg-card p-6"><h2 className="mb-4 text-lg">Pipeline Goals</h2><GoalsEditor /></section>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="rounded-2xl border border-black/5 bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3"><div className="rounded-xl bg-red/10 p-2.5 text-red"><Mail className="h-5 w-5" /></div><div><h2 className="text-lg font-semibold">Lead notification emails</h2><p className="mt-1 text-sm text-muted-foreground">Every new and completed seller lead alert is sent to all addresses below.</p></div></div>
        {activeCount === 0 && !loading && <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertTriangle className="h-5 w-5 shrink-0" /><span><strong>No active recipients.</strong> Alerts will fall back to dolmarcross@gmail.com.</span></div>}
        <div className="mt-6 divide-y divide-black/5">
          {loading ? <p className="py-6 text-sm text-muted-foreground">Loading recipients…</p> : recipients.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No recipients have been added.</p> : recipients.map((recipient) => <div key={recipient.id} className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{recipient.email}</p><p className="mt-0.5 text-xs text-muted-foreground">{recipient.label || "No label"}</p></div>
            <div className="flex items-center gap-2"><Switch aria-label={`${recipient.active ? "Disable" : "Enable"} ${recipient.email}`} checked={recipient.active} onCheckedChange={(active) => void toggleRecipient(recipient, active)} /><span className="w-12 text-xs text-muted-foreground">{recipient.active ? "Active" : "Off"}</span></div>
            <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Remove ${recipient.email}`}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remove {recipient.email}?</AlertDialogTitle><AlertDialogDescription>This address will no longer receive seller lead alerts.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => void removeRecipient(recipient)}>Remove recipient</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
          </div>)}
        </div>
        <form onSubmit={(event) => void addRecipient(event)} className="mt-6 border-t border-black/5 pt-6">
          <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="recipient-email">Email address</Label><Input id="recipient-email" type="email" autoComplete="off" className="mt-2" placeholder="name@company.com" value={email} onChange={(event) => setEmail(event.target.value)} /></div><div><Label htmlFor="recipient-label">Label <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="recipient-label" className="mt-2" placeholder="Team member" value={label} onChange={(event) => setLabel(event.target.value)} /></div></div>
          {formError && <p role="alert" className="mt-3 text-sm text-red">{formError}</p>}
          <Button type="submit" className="mt-4 bg-red text-primary-foreground hover:bg-red/90" disabled={adding}>{adding ? <Loader2 className="animate-spin" /> : <Plus />}Add recipient</Button>
        </form>
      </section>
      <aside className="space-y-6">
        <section className="rounded-2xl border border-black/5 bg-card p-5 shadow-sm"><h2 className="text-lg font-semibold">Email sending status</h2><div className={`mt-4 flex items-start gap-3 rounded-xl p-4 ${status.configured ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{status.configured ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <AlertTriangle className="h-5 w-5 shrink-0" />}<div className="text-sm"><strong>{status.configured ? "Configured" : "Not configured"}</strong><p className="mt-1 leading-5">{status.configured ? `${status.provider === "resend" ? "Resend" : "Lovable Emails"} is ready to accept alerts.` : "No email provider is configured. Lead saving continues normally and alerts are skipped."}</p></div></div><Button className="mt-4 w-full" variant="outline" disabled={!status.configured || !testLead || sending} onClick={() => void sendTest()}>{sending ? <Loader2 className="animate-spin" /> : <Send />}Send test alert</Button><p className="mt-3 text-xs leading-5 text-muted-foreground">{testLead ? `Sends the completed alert for ${leadFullName(testLead)} to every active recipient.` : "Add a TEST lead to enable test alerts."}</p></section>
      </aside>
    </div>
    <section className="mt-6 rounded-2xl border border-black/5 bg-card p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="flex items-center gap-2 text-lg font-semibold"><Eye className="h-5 w-5 text-red" />Preview alert</h2><p className="mt-1 text-sm text-muted-foreground">Rendered from the latest TEST lead. Nothing is sent.</p></div><div className="inline-flex rounded-lg border bg-muted/30 p-1"><Button size="sm" variant="ghost" className={previewKind === "new" ? "bg-card shadow-sm" : ""} onClick={() => setPreviewKind("new")}>New lead</Button><Button size="sm" variant="ghost" className={previewKind === "complete" ? "bg-card shadow-sm" : ""} onClick={() => setPreviewKind("complete")}>Completed</Button></div></div>{preview && <p className="mt-4 break-words rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground"><strong className="text-foreground">Subject:</strong> {preview.subject}</p>}{testLead ? <iframe ref={iframeRef} title="Lead alert email preview" className="mt-5 h-[900px] w-full rounded-xl border bg-white" sandbox="allow-same-origin" /> : <div className="mt-5 flex items-center gap-2 rounded-xl bg-muted/40 p-8 text-sm text-muted-foreground"><XCircle className="h-5 w-5" />No TEST lead is available for preview.</div>}</section>
  </div>;
}
