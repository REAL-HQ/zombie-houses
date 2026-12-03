import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, Clipboard, ExternalLink, Mail, MapPin, MessageCircle, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PIPELINE_STAGES, formatMoney, getPipelineStage, type PipelineStageId } from "@/lib/pipeline-config";
import { displayPhone, phoneHref } from "@/lib/phone";
import { answerValue, consentRecord, formatAnswer, formatEt, leadFullName, type SellerLead } from "@/lib/seller-lead-admin";
import { SELLER_ANSWER_QUESTIONS } from "@/lib/seller-funnel";
import { LeadStatusBadges } from "@/components/admin/LeadStatusBadges";

const FUNNEL_QUESTIONS: Record<string, string> = {
  timeline: "How soon are you looking to sell?",
  ...SELLER_ANSWER_QUESTIONS,
};

const FUNNEL_STEPS = [
  ["timeline"],
  ["address_confirmed"],
  ["is_owner"],
  ["has_agent"],
  ["property_type"],
  ["bedrooms", "bathrooms"],
  ["pool"],
  ["garage_spaces", "carport_spaces"],
  ["occupancy"],
  ["condition"],
  ["asking_price", "best_cash_price"],
  ["sell_reason", "sell_reason_other"],
] as const;

export function LeadDetailSheet({ lead, open, onOpenChange, onStageChange, onNotesSave, onDelete }: {
  lead: SellerLead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStageChange: (id: string, stage: PipelineStageId) => Promise<unknown>;
  onNotesSave: (id: string, notes: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState("");
  useEffect(() => setNotes(lead?.owner_notes ?? ""), [lead?.id, lead?.owner_notes]);
  const currentStage = getPipelineStage(lead?.stage ?? "new");
  const name = lead ? leadFullName(lead) : "Lead details";

  async function copyConsent() {
    if (!lead) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(consentRecord(lead), null, 2));
      toast.success("Consent record copied");
    } catch {
      toast.error("Unable to copy consent record");
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-xl">
        {lead && (
          <div className="p-6">
            <SheetHeader className="pr-8">
              <SheetTitle className="text-2xl">{name}</SheetTitle>
              <SheetDescription>Received {formatEt(lead.created_at)}</SheetDescription>
              <LeadStatusBadges lead={lead} />
            </SheetHeader>

            <div className="mt-5 flex gap-2">
              <Button asChild size="sm" variant="outline"><a href={phoneHref(lead.phone)} aria-label={`Call ${name}`}><Phone /> Call</a></Button>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span><Button asChild={lead.sms_opt_in} size="sm" variant="outline" disabled={!lead.sms_opt_in}>{lead.sms_opt_in ? <a href={`sms:${lead.phone}`}><MessageCircle /> Text</a> : <><MessageCircle /> Text</>}</Button></span>
                  </TooltipTrigger>
                  {!lead.sms_opt_in && <TooltipContent>No SMS consent</TooltipContent>}
                </Tooltip>
              </TooltipProvider>
              <Button asChild size="sm" variant="outline"><a href={`mailto:${lead.email}`}><Mail /> Email</a></Button>
            </div>

            <div className="mt-6 grid gap-4 rounded-2xl border-black/5 bg-muted/30 p-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="lead-stage">Pipeline stage</label>
                <Select value={lead.stage} onValueChange={(value) => void onStageChange(lead.id, value as PipelineStageId)}>
                  <SelectTrigger id="lead-stage" className="mt-2 bg-card"><SelectValue /></SelectTrigger>
                  <SelectContent>{PIPELINE_STAGES.map((stage) => <SelectItem key={stage.id} value={stage.id}>{stage.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="owner-notes">Notes</label>
                <Textarea id="owner-notes" className="mt-2 min-h-24 bg-card" placeholder="Add notes about this seller…" value={notes} onChange={(event) => setNotes(event.target.value)} onBlur={() => { if (notes !== (lead.owner_notes ?? "")) void onNotesSave(lead.id, notes); }} />
              </div>
            </div>

            <DetailSection title="Contact">
              <DetailRow label="Name" value={name} />
              <DetailRow label="Phone" value={<a className="text-red hover:underline" href={phoneHref(lead.phone)}>{displayPhone(lead.phone)}</a>} />
              <DetailRow label="Email" value={<a className="break-all text-red hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a>} />
            </DetailSection>

            <DetailSection title="Property">
              <DetailRow label="Address" value={lead.address} />
              <DetailRow label="Address line" value={lead.address_line1} />
              <DetailRow label="City / State / ZIP" value={[lead.city, lead.state, lead.postcode].filter(Boolean).join(", ") || "—"} />
              <DetailRow label="County" value={lead.county} />
              <DetailRow label="Coordinates" value={lead.lat != null && lead.lng != null ? `${lead.lat}, ${lead.lng}` : "—"} />
              {lead.lat != null && lead.lng != null && <a className="inline-flex items-center gap-1.5 text-sm font-medium text-red hover:underline" href={`https://www.google.com/maps?q=${lead.lat},${lead.lng}`} target="_blank" rel="noreferrer"><MapPin className="h-3.5 w-3.5" /> Open in Google Maps <ExternalLink className="h-3 w-3" /></a>}
              <DetailRow label="Address confirmed" value={formatAnswer(lead.address_confirmed)} />
              <DetailRow label="Provider / Place ID" value={[lead.address_provider, lead.address_place_id].filter(Boolean).join(" · ") || "—"} />
            </DetailSection>

            <DetailSection title="Funnel Answers">
              {FUNNEL_STEPS.flatMap((keys, index) => keys.map((key) => {
                const reached = (lead.last_step ?? 0) >= index + 1;
                const answer = answerValue(lead.answers, key);
                const value = !reached ? "Not reached" : answer == null ? "—" : formatAnswer(answer);
                return <DetailRow key={key} label={`${index + 1}. ${FUNNEL_QUESTIONS[key]}`} value={value} />;
              }))}
            </DetailSection>

            <DetailSection title="Pricing">
              <DetailRow label="Asking price" value={formatMoney(lead.asking_price)} />
              <DetailRow label="Best cash price" value={formatMoney(lead.best_cash_price)} />
            </DetailSection>

            <DetailSection title="Notifications">
              <DetailRow label="New-lead alert" value={lead.alert_new_sent_at ? `Sent ${formatEt(lead.alert_new_sent_at)}` : "Not sent"} />
              <DetailRow label="Completed-lead alert" value={lead.alert_complete_sent_at ? `Sent ${formatEt(lead.alert_complete_sent_at)}` : "Not sent"} />
              <DetailRow label="Latest delivery error" value={lead.alert_last_error || "None"} />
            </DetailSection>

            <DetailSection title="Attribution">
              <DetailRow label="Source" value={lead.source} />
              <DetailRow label="Landing page" value={lead.landing_page} />
              <DetailRow label="Referrer" value={lead.referrer} />
              {(["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const).map((key) => <DetailRow key={key} label={key} value={lead[key]} />)}
            </DetailSection>

            <section className="mt-4 rounded-2xl border border-red/20 bg-red/5 p-4">
              <div className="flex items-center justify-between gap-3">
                <div><h3 className="font-semibold">SMS Consent Record</h3><p className="mt-1 text-xs text-muted-foreground">TCPA / 10DLC consent evidence</p></div>
                <Button variant="outline" size="sm" onClick={() => void copyConsent()}><Clipboard /> Copy consent record</Button>
              </div>
              <div className="mt-4">
                <DetailRow label="Opted in" value={lead.sms_opt_in ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700"><Check className="h-4 w-4" /> Yes</span> : "No"} />
                {lead.sms_opt_in && <>
                  <DetailRow label="Timestamp (ET)" value={formatEt(lead.sms_consent_at)} />
                  <DetailRow label="Timestamp (UTC ISO)" value={lead.sms_consent_at ? new Date(lead.sms_consent_at).toISOString() : "—"} />
                  <DetailRow label="IP address" value={lead.sms_consent_ip} />
                  <DetailRow label="User agent" value={lead.sms_consent_user_agent} />
                  <DetailRow label="Page URL" value={lead.sms_consent_page_url} />
                  <DetailRow label="Consent version" value={lead.consent_version} />
                  <ConsentText text={lead.sms_consent_text} />
                </>}
                <h4 className="mb-3 mt-6 text-sm font-semibold">Form submission consent</h4>
                <DetailRow label="Timestamp (ET)" value={formatEt(lead.consent_at)} />
                <DetailRow label="Timestamp (UTC ISO)" value={lead.consent_at ? new Date(lead.consent_at).toISOString() : "—"} />
                <DetailRow label="IP address" value={lead.consent_ip} />
                <DetailRow label="User agent" value={lead.consent_user_agent} />
                <DetailRow label="Page URL" value={lead.consent_page_url} />
                <ConsentText text={lead.submit_consent_text} />
              </div>
            </section>

            <section className="mt-6 rounded-2xl border border-red/20 p-4">
              <h3 className="text-[10px] font-semibold uppercase tracking-wider text-red">Danger zone</h3>
              <p className="mt-2 text-xs text-muted-foreground">Permanently delete this seller lead and its consent record.</p>
              <AlertDialog>
                <AlertDialogTrigger asChild><Button variant="destructive" size="sm" className="mt-4"><Trash2 /> Delete lead</Button></AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Delete {name}?</AlertDialogTitle><AlertDialogDescription>This permanently removes the seller lead and cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { void onDelete(lead.id).then(() => onOpenChange(false)); }}>Delete lead</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-4 rounded-2xl border-black/5 bg-card p-4 shadow-sm"><h3 className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3><div className="divide-y divide-black/5">{children}</div></section>;
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return <div className="grid gap-1 py-2.5 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,1.2fr)] sm:gap-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words text-sm">{value ?? "—"}</dd></div>;
}

function ConsentText({ text }: { text: string | null }) {
  return <div className="my-3 whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-xs leading-5 text-muted-foreground">{text || "—"}</div>;
}
