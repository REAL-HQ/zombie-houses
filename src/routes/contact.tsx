import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BUSINESS } from "@/lib/business";
import { CONTACT_MESSAGE_GENERIC_ERROR, contactMessageSchema } from "@/lib/contact-message";
import { submitContactMessage } from "@/lib/contact-message.functions";
import { nextPhoneValue } from "@/lib/phone";
import { CONSENT_VERSION, SMS_CONSENT_DISCLOSURE, SMS_CONSENT_LABEL } from "@/lib/sell-funnel-consent";

const title = "Contact | Zombie Houses";
const description = "Contact Zombie Houses in Tampa Bay by phone, email, or our secure contact form.";
type ContactField = "name" | "email" | "phone" | "message" | "sms_opt_in";
type ContactErrors = Partial<Record<ContactField, string>>;

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});

const fieldClass = "h-12 border-black/10 bg-card px-4 shadow-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-0";

function ContactPage() {
  const submit = useServerFn(submitContactMessage);
  const [values, setValues] = useState({ name: "", email: "", phone: "", message: "", smsOptIn: false, company: "" });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  function update(field: "name" | "email" | "message", value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function updatePhone(raw: string, cursor?: number | null) {
    const phone = nextPhoneValue(values.phone, raw, cursor);
    setValues((current) => ({ ...current, phone, smsOptIn: phone ? current.smsOptIn : false }));
    setErrors((current) => ({ ...current, phone: undefined, sms_opt_in: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const parsed = contactMessageSchema.safeParse({
      name: values.name,
      email: values.email,
      phone: values.phone,
      message: values.message,
      sms_opt_in: values.smsOptIn,
      page_url: window.location.href,
      company: values.company,
    });
    if (!parsed.success) {
      const nextErrors: ContactErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "company") setFormError(CONTACT_MESSAGE_GENERIC_ERROR);
        else if (field === "name" || field === "email" || field === "phone" || field === "message" || field === "sms_opt_in") {
          nextErrors[field] ??= issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setBusy(true);
    try {
      await submit({ data: parsed.data });
      setSent(true);
    } catch {
      setFormError(`${CONTACT_MESSAGE_GENERIC_ERROR} You can also call us at ${BUSINESS.phone}.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8 md:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
          <div>
            <p data-contact-eyebrow className="text-sm font-bold uppercase tracking-wider text-red">Contact</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-foreground md:text-5xl">Get In Touch</h1>
            <div className="mt-10 space-y-5 text-base text-foreground">
              <p className="max-w-md leading-7 text-muted-foreground">Have a question about your property or our services? Send us a message or reach out directly.</p>
              <p><strong>Phone:</strong> <a href={`tel:${BUSINESS.phoneHref}`} className="text-red underline">{BUSINESS.phone}</a></p>
              <p><strong>Email:</strong> <a href={`mailto:${BUSINESS.email}`} className="break-all text-red underline">{BUSINESS.email}</a></p>
              <p><strong>Address:</strong> {BUSINESS.address}</p>
            </div>
          </div>

          <div data-contact-card className="rounded-2xl border border-black/10 bg-card p-5 shadow-[0_14px_40px_rgba(15,23,42,0.07)] sm:p-7">
            {sent ? (
              <div role="status" className="flex min-h-[420px] flex-col items-center justify-center py-10 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red/10 text-red"><CheckCircle2 className="h-7 w-7" /></span>
                <h2 className="mt-5 font-display text-3xl font-bold">Thanks, We'll Be In Touch Soon</h2>
                <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">Your message has been received. Our team will respond using the contact details you provided.</p>
              </div>
            ) : (
              <form onSubmit={(event) => void onSubmit(event)} noValidate>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contact-name">Name <span className="text-red">*</span></Label>
                    <Input id="contact-name" autoComplete="name" className={`${fieldClass} mt-2`} value={values.name} onChange={(event) => update("name", event.target.value)} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} />
                    <FieldError id="contact-name-error" message={errors.name} />
                  </div>
                  <div>
                    <Label htmlFor="contact-email">Email <span className="text-red">*</span></Label>
                    <Input id="contact-email" type="email" autoComplete="email" className={`${fieldClass} mt-2`} value={values.email} onChange={(event) => update("email", event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} />
                    <FieldError id="contact-email-error" message={errors.email} />
                  </div>
                </div>
                <div className="mt-5">
                  <Label htmlFor="contact-phone">Phone <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Input id="contact-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(813) 555-0123" className={`${fieldClass} mt-2`} value={values.phone} onChange={(event) => updatePhone(event.target.value, event.target.selectionStart)} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "contact-phone-error" : undefined} />
                  <FieldError id="contact-phone-error" message={errors.phone} />
                </div>
                <div className="mt-5">
                  <Label htmlFor="contact-message">Message <span className="text-red">*</span></Label>
                  <Textarea id="contact-message" className="mt-2 min-h-36 resize-y border-black/10 bg-card px-4 py-3 shadow-none focus-visible:ring-2 focus-visible:ring-red focus-visible:ring-offset-0" value={values.message} onChange={(event) => update("message", event.target.value)} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "contact-message-error" : undefined} />
                  <div className="flex items-start justify-between gap-3"><FieldError id="contact-message-error" message={errors.message} /><span className="ml-auto mt-1.5 text-[11px] text-muted-foreground">{values.message.length}/4000</span></div>
                </div>

                {values.phone && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl bg-muted/40 p-4">
                    <Checkbox id="contact-sms-consent" checked={values.smsOptIn} onCheckedChange={(checked) => { setValues((current) => ({ ...current, smsOptIn: checked === true })); setErrors((current) => ({ ...current, sms_opt_in: undefined })); }} className="mt-0.5 h-5 w-5 border-black/25 data-[state=checked]:border-red data-[state=checked]:bg-red" aria-describedby={errors.sms_opt_in ? "contact-sms-error" : undefined} />
                    <div>
                      <label htmlFor="contact-sms-consent" className="cursor-pointer text-xs font-medium leading-relaxed text-foreground">{SMS_CONSENT_LABEL} <span className="font-normal text-muted-foreground">(Optional)</span></label>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{SMS_CONSENT_DISCLOSURE.split("View our Terms and Privacy Policy.")[0]}View our <Link to="/terms" target="_blank" rel="noreferrer" className="underline">Terms</Link>, <Link to="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</Link>, and <Link to="/sms-terms" target="_blank" rel="noreferrer" className="underline">SMS Terms</Link>.</p>
                      <FieldError id="contact-sms-error" message={errors.sms_opt_in} />
                    </div>
                  </div>
                )}

                <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor="contact-company">Company</label><input id="contact-company" tabIndex={-1} autoComplete="off" value={values.company} onChange={(event) => setValues((current) => ({ ...current, company: event.target.value }))} /></div>
                <input type="hidden" name="consent_version" value={CONSENT_VERSION} />
                {formError && <p role="alert" className="mt-5 rounded-xl border border-red/20 bg-red/5 p-3 text-sm leading-6 text-red">{formError}</p>}
                <button type="submit" disabled={busy} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-red px-6 font-display text-base font-bold text-primary-foreground shadow-[0_6px_0_0_color-mix(in_oklab,var(--red)_60%,transparent)] transition-colors hover:bg-red/90 disabled:cursor-not-allowed disabled:opacity-60">
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-4 w-4" />}{busy ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-red">{message}</p> : null;
}
