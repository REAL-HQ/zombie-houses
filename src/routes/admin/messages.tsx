import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { Check, Mail, MessageSquare, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { CONTACT_MESSAGE_COLUMNS, type ContactMessage } from "@/lib/contact-message";
import { displayPhone, phoneHref } from "@/lib/phone";

const searchSchema = z.object({
  test: fallback(z.boolean(), false).default(false),
  id: z.string().uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/admin/messages")({
  validateSearch: zodValidator(searchSchema),
  ssr: false,
  head: () => ({
    meta: [
      { title: "Contact Messages | Zombie Houses Back Office" },
      { name: "description", content: "Review private Zombie Houses contact-page messages." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Contact Messages | Zombie Houses Back Office" },
      { property: "og:description", content: "Internal contact-message inbox." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactMessagesPage,
});

function formatReceived(value: string): string {
  return `${new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value))} ET`;
}

function ContactMessagesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/admin/messages" });
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    const { data, error: queryError } = await supabase.from("contact_messages").select(CONTACT_MESSAGE_COLUMNS).order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      setMessages((data ?? []) as unknown as ContactMessage[]);
      setError("");
    }
    if (!quiet) setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase.channel("admin-contact-messages").on("postgres_changes", { event: "*", schema: "public", table: "contact_messages" }, () => void load(true)).subscribe();
    const interval = window.setInterval(() => void load(true), 30_000);
    return () => {
      window.clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [load]);

  const visibleMessages = useMemo(() => messages.filter((message) => search.test || !message.is_test), [messages, search.test]);
  const selected = search.id ? messages.find((message) => message.id === search.id) ?? null : null;

  function setShowTest(test: boolean) {
    void navigate({ search: (current) => ({ ...current, test }), replace: true });
  }

  function closeDetail() {
    void navigate({ search: (current) => ({ ...current, id: undefined }), replace: true });
  }

  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader title="Messages" description="Contact-page submissions, newest first" />
      <div className="mb-5 flex items-center justify-between rounded-2xl border border-black/5 bg-card px-5 py-4 shadow-sm">
        <div><p className="text-sm font-semibold">Inbox</p><p className="mt-0.5 text-xs text-muted-foreground">{visibleMessages.length} message{visibleMessages.length === 1 ? "" : "s"}</p></div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium"><Switch checked={search.test} onCheckedChange={setShowTest} />Show test</label>
      </div>

      {loading ? <div className="rounded-2xl border-black/5 bg-card py-20 text-center text-sm text-muted-foreground shadow-sm">Loading messages…</div> : error ? <div role="alert" className="rounded-2xl border border-red/20 bg-red/5 p-6 text-sm text-red">{error}</div> : visibleMessages.length === 0 ? <div className="rounded-2xl border-black/5 bg-card py-20 text-center shadow-sm"><MessageSquare className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">No contact messages to show.</p></div> : (
        <div className="overflow-x-auto rounded-2xl border border-black/5 bg-card shadow-sm">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead><tr className="border-b border-black/5 bg-muted/30 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"><th className="px-5 py-3">Received</th><th className="px-5 py-3">Name</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Message</th><th className="px-5 py-3">SMS</th></tr></thead>
            <tbody className="divide-y divide-black/5">
              {visibleMessages.map((message) => (
                <tr key={message.id} className="cursor-pointer transition-colors hover:bg-muted/20" onClick={() => void navigate({ search: (current) => ({ ...current, id: message.id }) })}>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-muted-foreground">{formatReceived(message.created_at)}</td>
                  <td className="px-5 py-4"><button type="button" className="text-left text-sm font-semibold hover:text-red" onClick={(event) => { event.stopPropagation(); void navigate({ search: (current) => ({ ...current, id: message.id }) }); }}>{message.name}</button>{message.is_test && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[9px] font-bold text-muted-foreground">TEST</span>}</td>
                  <td className="px-5 py-4 text-xs"><a className="block text-red hover:underline" href={`mailto:${message.email}`} onClick={(event) => event.stopPropagation()}>{message.email}</a>{message.phone && <a className="mt-1 block text-muted-foreground hover:text-foreground" href={phoneHref(message.phone)} onClick={(event) => event.stopPropagation()}>{displayPhone(message.phone)}</a>}</td>
                  <td className="max-w-md px-5 py-4"><p className="truncate text-sm text-muted-foreground">{message.message}</p></td>
                  <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${message.sms_opt_in ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{message.sms_opt_in ? "Opted in" : "No"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MessageDetail message={selected} open={selected !== null} onOpenChange={(open) => { if (!open) closeDetail(); }} />
    </div>
  );
}

function MessageDetail({ message, open, onOpenChange }: { message: ContactMessage | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-xl">
        {message && <div className="p-6">
          <SheetHeader className="pr-8"><SheetTitle className="flex items-center gap-2 text-2xl">{message.name}{message.is_test && <span className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">TEST</span>}</SheetTitle><SheetDescription>Received {formatReceived(message.created_at)}</SheetDescription></SheetHeader>
          <div className="mt-5 flex flex-wrap gap-2">
            {message.phone && <Button asChild size="sm" variant="outline"><a href={phoneHref(message.phone)}><Phone />Call</a></Button>}
            <Button asChild size="sm" variant="outline"><a href={`mailto:${message.email}`}><Mail />Email</a></Button>
          </div>
          <DetailSection title="Message"><p className="whitespace-pre-wrap text-sm leading-7">{message.message}</p></DetailSection>
          <DetailSection title="Contact">
            <DetailRow label="Name" value={message.name} />
            <DetailRow label="Email" value={<a className="break-all text-red hover:underline" href={`mailto:${message.email}`}>{message.email}</a>} />
            <DetailRow label="Phone" value={message.phone ? <a className="text-red hover:underline" href={phoneHref(message.phone)}>{displayPhone(message.phone)}</a> : "—"} />
            <DetailRow label="SMS opt-in" value={message.sms_opt_in ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><Check className="h-4 w-4" />Yes</span> : "No"} />
            <DetailRow label="Source" value={message.source} />
          </DetailSection>
          <DetailSection title="Notifications">
            <DetailRow label="Alert claimed" value={message.alert_sent_at ? formatReceived(message.alert_sent_at) : "Not sent"} />
            <DetailRow label="Latest delivery message" value={message.alert_last_error || "None"} />
          </DetailSection>
          <section className="mt-4 rounded-2xl border border-red/20 bg-red/5 p-4">
            <h3 className="font-semibold">SMS Consent Record</h3><p className="mt-1 text-xs text-muted-foreground">TCPA / 10DLC consent evidence</p>
            <div className="mt-3 divide-y divide-black/5">
              <DetailRow label="Opted in" value={message.sms_opt_in ? "Yes" : "No"} />
              {message.sms_opt_in && <>
                <DetailRow label="Timestamp (ET)" value={formatReceived(message.sms_consent_at ?? message.created_at)} />
                <DetailRow label="Timestamp (UTC ISO)" value={message.sms_consent_at ? new Date(message.sms_consent_at).toISOString() : "—"} />
                <DetailRow label="IP address" value={message.sms_consent_ip} />
                <DetailRow label="User agent" value={message.sms_consent_user_agent} />
                <DetailRow label="Page URL" value={message.sms_consent_page_url} />
                <DetailRow label="Consent version" value={message.consent_version} />
                <ConsentText text={message.sms_consent_text} />
              </>}
              <h4 className="pt-5 text-sm font-semibold">Form submission consent</h4>
              <DetailRow label="Timestamp (UTC ISO)" value={message.consent_at ? new Date(message.consent_at).toISOString() : "—"} />
              <DetailRow label="IP address" value={message.consent_ip} />
              <DetailRow label="User agent" value={message.consent_user_agent} />
              <DetailRow label="Page URL" value={message.consent_page_url} />
            </div>
          </section>
        </div>}
      </SheetContent>
    </Sheet>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-4 rounded-2xl border border-black/5 bg-card p-4 shadow-sm"><h3 className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3><div className="divide-y divide-black/5">{children}</div></section>;
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.2fr)] sm:gap-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words text-sm">{value ?? "—"}</dd></div>;
}

function ConsentText({ text }: { text: string | null }) {
  return <div className="my-3 whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-xs leading-5 text-muted-foreground">{text || "—"}</div>;
}
