import { ClientOnly, Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, Loader2 } from "lucide-react";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Nav } from "@/components/Nav";
import { AddressAutocomplete } from "@/components/sell/AddressAutocomplete";
import { SellerFunnelIllustration } from "@/components/sell/funnel/SellerFunnelIllustration";
import { SellerFunnelProgress } from "@/components/sell/funnel/SellerFunnelProgress";
import { Checkbox } from "@/components/ui/checkbox";
import { BUSINESS } from "@/lib/business";
import { nextPhoneValue } from "@/lib/phone";
import { SMS_CONSENT_DISCLOSURE, SMS_CONSENT_LABEL, SUBMIT_CONSENT_LINE } from "@/lib/sell-funnel-consent";
import {
  captureSellerAttribution,
  readSellerAttribution,
  readSellerLeadSession,
  sellerContactSchema,
  SELLER_TIMELINE_OPTIONS,
  SELLER_LEAD_SESSION_KEY,
  type AddressComponents,
  type SellerAnswerKey,
  type SellerAnswerPatch,
  type SellerAnswerValue,
  type SellerAnswers,
  type SellerContact,
} from "@/lib/seller-funnel";
import { completeSellerLead, createSellerLead, getSellerLeadProgress, updateSellerLead } from "@/lib/seller-funnel.functions";
import { sellerFlow, type SellerBasePath } from "@/lib/seller-flow";
import { cn } from "@/lib/utils";

const AddressMap = lazy(() => import("@/components/sell/funnel/AddressConfirmationMap").then((module) => ({ default: module.AddressConfirmationMap })));

export type SellerFunnelSearch = {
  address?: string;
  address_line1?: string;
  city?: string;
  state?: string;
  postcode?: string;
  county?: string;
  lat?: string;
  lng?: string;
  address_provider?: string;
  address_place_id?: string;
  lead?: string;
  step?: string;
};

type ContactErrors = Partial<Record<keyof SellerContact, string>>;
type Credentials = { leadId: string; token: string };

const reasonOptions = ["Need Quick Sale", "Distressed Property", "Foreclosure", "Financial Difficulties", "Tired Landlord", "Tenant Issues", "Divorce", "Inheritance", "Job Relocation", "Emergency Reasons", "Other"] as const;

const primaryButton = "h-14 w-full rounded-xl bg-red text-base font-bold text-primary-foreground shadow-[0_6px_0_0_color-mix(in_oklab,var(--red)_60%,transparent)] transition-all hover:brightness-110 active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50";
const fieldClass = "h-12 lg:h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-base text-foreground outline-none transition focus:border-red focus:ring-1 focus:ring-red md:text-sm";

function LegalLinks({ text }: { text: string }) {
  const beforeTerms = text.split("Terms")[0];
  return <>{beforeTerms}<Link to="/terms" target="_blank" rel="noreferrer" className="underline underline-offset-2">Terms</Link> and <Link to="/privacy" target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</Link>.</>;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-red">{message}</p> : null;
}

function OptionButtons({ options, value, onSelect, disabled }: { options: readonly { value: string; label: string }[]; value: SellerAnswerValue | undefined; onSelect: (value: string) => void; disabled: boolean }) {
  return (
    <div className={cn("mt-8 space-y-3", options.length > 8 ? "lg:grid lg:grid-cols-3 lg:gap-2 lg:space-y-0" : options.length > 4 ? "lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0" : "")}>
      {options.map((option) => {
        const selected = value === option.value || ((value === true || value === false) && ((value && option.value === "Yes") || (!value && option.value === "No")));
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(option.value)}
            className={cn(
              "h-14 w-full rounded-xl border-2 px-5 text-left text-base font-semibold transition-colors",
              selected ? "border-red bg-red text-primary-foreground" : "border-black/15 bg-background text-foreground hover:border-red hover:bg-red/5 hover:text-red",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function QuestionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h1
      data-seller-question
      className={cn(
        "font-display w-full min-w-0 text-2xl font-bold leading-tight lg:whitespace-nowrap lg:text-[clamp(17px,1.45vw,22px)]",
        className,
      )}
    >
      {children}
    </h1>
  );
}



function CurrencyField({ id, value, onChange, error }: { id: string; value: string; onChange: (value: string) => void; error?: string }) {
  return (
    <>
      <div className="relative mt-8">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-muted-foreground">$</span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 9);
            onChange(digits ? Number(digits).toLocaleString("en-US") : "");
          }}
          placeholder="0"
          className={cn(fieldClass, "h-14 pl-9 text-lg")}
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </>
  );
}

export function SellerFunnel({ search, basePath = "/sell" }: { search: SellerFunnelSearch; basePath?: SellerBasePath }) {
  const flow = sellerFlow(basePath);
  const navigate = useNavigate();
  const createLead = useServerFnCompat(createSellerLead);
  const updateLead = useServerFnCompat(updateSellerLead);
  const completeLead = useServerFnCompat(completeSellerLead);
  const getProgress = useServerFnCompat(getSellerLeadProgress);
  const requestedStep = search.step ?? "1";
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [address, setAddress] = useState(search.address ?? "");
  const [addressComponents, setAddressComponents] = useState<AddressComponents | null>(() => {
    const lat = Number(search.lat);
    const lng = Number(search.lng);
    return search.address && Number.isFinite(lat) && Number.isFinite(lng) && search.lat !== undefined && search.lng !== undefined ? {
      line1: search.address_line1 ?? search.address,
      city: search.city ?? "",
      state: search.state ?? "",
      postcode: search.postcode ?? "",
      county: search.county ?? "",
      lat,
      lng,
      provider: "photon",
      osm_id: search.address_place_id ?? "",
    } : null;
  });
  const [contact, setContact] = useState({ first_name: "", last_name: "", email: "", phone: "", timeline: "" });
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [company, setCompany] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [answers, setAnswers] = useState<SellerAnswers>({});
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [resuming, setResuming] = useState(Boolean(search.lead));
  const step = credentials ? requestedStep : "1";
  const backSpacerRef = useRef<HTMLDivElement>(null);
  const backRowRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const align = () => {
      const spacer = backSpacerRef.current;
      const back = backRowRef.current;
      const card = document.querySelector("[data-seller-first-card]");
      if (!spacer || !back) return;
      if (window.innerWidth < 1024 || !card) {
        spacer.style.height = "0px";
        return;
      }
      const current = spacer.getBoundingClientRect().height;
      const next = Math.max(0, current + (card.getBoundingClientRect().top - back.getBoundingClientRect().top));
      if (Math.abs(next - current) > 0.5) spacer.style.height = `${next}px`;
    };
    align();
    const frame = window.requestAnimationFrame(align);
    const observer = new ResizeObserver(align);
    observer.observe(document.documentElement);
    const card = document.querySelector("[data-seller-first-card]");
    if (card) observer.observe(card);
    window.addEventListener("resize", align);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", align);
    };
  }, [step, credentials, resuming]);
  const [numeric, setNumeric] = useState({ bedrooms: "", bathrooms: "", garage_spaces: "0", carport_spaces: "0", asking_price: "", best_cash_price: "" });

  useEffect(() => {
    captureSellerAttribution(window.location.search, window.location.href, document.referrer, window.sessionStorage, flow.attributionKey);
    const stored = readSellerLeadSession(window.sessionStorage);
    if (!search.lead || !stored || stored.leadId !== search.lead) {
      setResuming(false);
      return;
    }
    setCredentials(stored);
    void getProgress({ data: stored }).then((progress) => {
      setFirstName(progress.first_name);
      setAddress(progress.address);
      if (progress.lat !== null && progress.lng !== null) {
        setAddressComponents((current) => current ?? { line1: progress.address, city: "", state: "", postcode: "", county: "", lat: progress.lat!, lng: progress.lng!, provider: "photon", osm_id: "" });
      }
      setAnswers({
        address_confirmed: progress.address_confirmed ?? undefined,
        is_owner: progress.is_owner ?? undefined,
        has_agent: progress.has_agent ?? undefined,
        property_type: progress.property_type ?? undefined,
        bedrooms: progress.bedrooms ?? undefined,
        bathrooms: progress.bathrooms ?? undefined,
        pool: progress.pool ?? undefined,
        garage_spaces: progress.garage_spaces ?? undefined,
        carport_spaces: progress.carport_spaces ?? undefined,
        occupancy: progress.occupancy ?? undefined,
        condition: progress.condition ?? undefined,
        asking_price: progress.asking_price ?? undefined,
        best_cash_price: progress.best_cash_price ?? undefined,
        sell_reason: progress.sell_reason ?? undefined,
        sell_reason_other: progress.sell_reason_other ?? undefined,
      });
      setNumeric({
        bedrooms: progress.bedrooms?.toString() ?? "",
        bathrooms: progress.bathrooms?.toString() ?? "",
        garage_spaces: progress.garage_spaces?.toString() ?? "0",
        carport_spaces: progress.carport_spaces?.toString() ?? "0",
        asking_price: progress.asking_price?.toLocaleString("en-US") ?? "",
        best_cash_price: progress.best_cash_price?.toLocaleString("en-US") ?? "",
      });
    }).catch(() => {
      window.sessionStorage.removeItem(SELLER_LEAD_SESSION_KEY);
      setCredentials(null);
      void navigate({ to: flow.detailsPath, search: { step: "1" }, replace: true });
    }).finally(() => setResuming(false));
  }, []);

  const goTo = (nextStep: string, replace = false) => {
    if (!credentials) {
      void navigate({ to: flow.detailsPath, search: { ...search, step: nextStep }, replace });
      return;
    }
    void navigate({ to: flow.detailsPath, search: { lead: credentials.leadId, step: nextStep }, replace });
  };

  const savePatch = async (patch: SellerAnswerPatch, lastStep: number) => {
    if (!credentials) throw new Error("Your lead session has expired. Please start again.");
    await updateLead({ data: { ...credentials, patch, lastStep } });
  };

  const chooseAnswer = async (key: SellerAnswerKey, rawValue: string, currentStep: number, nextStep: string) => {
    const booleanValue = rawValue === "Yes" ? true : rawValue === "No" ? false : undefined;
    const value = (key === "is_owner" || key === "has_agent" || key === "address_confirmed") ? booleanValue : rawValue;
    setAnswers((current) => ({ ...current, [key]: value ?? rawValue }));
    setBusy(true);
    setFormError("");
    try {
      await savePatch({ [key]: value }, currentStep);
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      if (key === "is_owner" && addressComponents?.lat !== undefined && addressComponents?.lng !== undefined) goTo("map");
      else goTo(nextStep);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't save your answer. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const saveAndAdvance = async (patch: SellerAnswerPatch, currentStep: number) => {
    setBusy(true);
    setFormError("");
    try {
      setAnswers((current) => ({ ...current, ...patch }));
      await savePatch(patch, currentStep);
      goTo(String(currentStep + 1));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't save your answer. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const validateContactField = (field: keyof SellerContact) => {
    const result = sellerContactSchema.safeParse({ address, ...contact });
    if (!result.success) {
      const message = result.error.issues.find((issue) => issue.path[0] === field)?.message;
      setErrors((current) => ({ ...current, [field]: message }));
    } else setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submitContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    const parsed = sellerContactSchema.safeParse({ address, ...contact });
    if (!parsed.success) {
      const nextErrors: ContactErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof SellerContact;
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const result = await createLead({ data: {
        ...parsed.data,
        address_components: addressComponents,
        sms_opt_in: smsOptIn,
        page_url: window.location.href,
        attribution: readSellerAttribution(window.sessionStorage, flow.attributionKey),
        base_path: basePath,
        company,
      } });
      const nextCredentials = { leadId: result.leadId, token: result.token };
      window.sessionStorage.setItem(SELLER_LEAD_SESSION_KEY, JSON.stringify(nextCredentials));
      setCredentials(nextCredentials);
      setFirstName(parsed.data.first_name);
      void navigate({ to: flow.detailsPath, search: { lead: result.leadId, step: "2" } });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "We couldn't save your information. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const goBack = () => {
    if (step === "map") goTo("2");
    else if (step === "3" && addressComponents) goTo("map");
    else {
      const previous = Math.max(1, Number(step) - 1);
      goTo(String(previous));
    }
  };

  const renderQuestion = (title: string, options: readonly { value: string; label: string }[], key: SellerAnswerKey, currentStep: number) => (
    <section>
      <QuestionTitle>{title}</QuestionTitle>
      <OptionButtons options={options} value={answers[key]} disabled={busy} onSelect={(value) => void chooseAnswer(key, value, currentStep, String(currentStep + 1))} />
    </section>
  );

  let content: React.ReactNode;
  if (step === "1" || !credentials) {
    content = (
      <section className="flex min-h-0 flex-1 flex-col lg:min-h-fit">
        <h1 data-seller-title className="font-display text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] lg:whitespace-nowrap lg:text-[clamp(24px,1.9vw,30px)] [@media(min-width:1024px)_and_(max-height:760px)]:mt-2">Get Your FREE Cash Offer In 7 Minutes</h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base lg:mt-1 lg:text-sm">A few quick questions about your property, then you're done.</p>
        <form noValidate onSubmit={(event) => void submitContact(event)} className="mt-5 flex flex-col rounded-2xl border border-black/5 bg-[#f5f6f7] p-5 md:p-6 lg:mt-3 lg:min-h-fit lg:flex-1 lg:px-5 lg:py-4 [@media(min-width:1024px)_and_(max-height:760px)]:mt-1">
          <div>
            <label htmlFor="seller-address" className="mb-1.5 lg:mb-1 lg:leading-4 block text-xs font-semibold text-foreground">Property Address</label>
            <AddressAutocomplete
              id="seller-address"
              value={address}
              onChange={setAddress}
              onSelect={setAddressComponents}
              onBlur={() => validateContactField("address")}
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? "seller-address-error" : undefined}
              inputClassName="h-12 lg:h-10 border-black/10"
            />
            <FieldError id="seller-address-error" message={errors.address} />
          </div>
          <div className="hidden lg:block grow basis-0 min-h-0 max-h-8" aria-hidden="true" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-2.5 lg:gap-2.5 [@media(min-width:1024px)_and_(max-height:760px)]:mt-1.5">
            <div>
              <label htmlFor="first-name" className="mb-1.5 lg:mb-1 lg:leading-4 block text-xs font-semibold">First Name</label>
              <input id="first-name" autoComplete="given-name" value={contact.first_name} onChange={(event) => setContact({ ...contact, first_name: event.target.value })} onBlur={() => validateContactField("first_name")} aria-invalid={Boolean(errors.first_name)} className={fieldClass} />
              <FieldError id="first-name-error" message={errors.first_name} />
            </div>
            <div>
              <label htmlFor="last-name" className="mb-1.5 lg:mb-1 lg:leading-4 block text-xs font-semibold">Last Name</label>
              <input id="last-name" autoComplete="family-name" value={contact.last_name} onChange={(event) => setContact({ ...contact, last_name: event.target.value })} onBlur={() => validateContactField("last_name")} aria-invalid={Boolean(errors.last_name)} className={fieldClass} />
              <FieldError id="last-name-error" message={errors.last_name} />
            </div>
          </div>
          <div className="hidden lg:block grow basis-0 min-h-0 max-h-8" aria-hidden="true" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-2.5 lg:gap-2.5 [@media(min-width:1024px)_and_(max-height:760px)]:mt-1.5">
            <div>
              <label htmlFor="seller-email" className="mb-1.5 lg:mb-1 lg:leading-4 block text-xs font-semibold">Email</label>
              <input id="seller-email" type="email" autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} onBlur={() => validateContactField("email")} aria-invalid={Boolean(errors.email)} className={fieldClass} />
              <FieldError id="seller-email-error" message={errors.email} />
            </div>
            <div>
              <label htmlFor="seller-phone" className="mb-1.5 lg:mb-1 lg:leading-4 block text-xs font-semibold">Mobile Phone</label>
              <input id="seller-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(813) 555-0123" value={contact.phone} onChange={(event) => setContact({ ...contact, phone: nextPhoneValue(contact.phone, event.target.value, event.target.selectionStart) })} onBlur={() => validateContactField("phone")} aria-invalid={Boolean(errors.phone)} className={fieldClass} />
              <FieldError id="seller-phone-error" message={errors.phone} />
            </div>
          </div>
          <div className="hidden lg:block grow basis-0 min-h-0 max-h-8" aria-hidden="true" />
          <fieldset className="mt-5 lg:mt-3">
            <legend className="mb-2 text-xs font-semibold">How soon are you looking to sell?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SELLER_TIMELINE_OPTIONS.map((option) => (
                <button key={option.value} type="button" aria-pressed={contact.timeline === option.value} onClick={() => { setContact({ ...contact, timeline: option.value }); setErrors((current) => ({ ...current, timeline: undefined })); }} className={cn("h-10 lg:h-9 rounded-full border px-2 text-sm font-semibold transition-colors", contact.timeline === option.value ? "border-red bg-red text-primary-foreground" : "border-black/15 bg-white text-foreground hover:border-red")}>{option.label}</button>
              ))}
            </div>
            <FieldError id="timeline-error" message={errors.timeline} />
          </fieldset>
          <div className="hidden lg:block grow basis-0 min-h-0 max-h-8" aria-hidden="true" />
          <div className="mt-5 flex items-start gap-3 lg:mt-3 lg:gap-2">
            <Checkbox id="seller-sms-consent" checked={smsOptIn} onCheckedChange={(checked) => setSmsOptIn(checked === true)} className="mt-0.5 h-5 w-5 border-black/25 data-[state=checked]:border-red data-[state=checked]:bg-red" />
            <div>
              <label htmlFor="seller-sms-consent" className="cursor-pointer text-xs font-medium leading-relaxed text-foreground lg:text-[13px] lg:leading-snug">{SMS_CONSENT_LABEL} <span className="font-normal text-muted-foreground">(Optional)</span></label>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:mt-1 lg:text-[11px] lg:leading-snug">{SMS_CONSENT_DISCLOSURE.split("View our Terms and Privacy Policy.")[0]}View our <Link to="/terms" target="_blank" rel="noreferrer" className="underline">Terms</Link> and <Link to="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</Link>.</p>
            </div>
          </div>
          <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor="seller-company">Company</label><input id="seller-company" tabIndex={-1} autoComplete="off" value={company} onChange={(event) => setCompany(event.target.value)} /></div>
          <div className="hidden lg:block grow basis-0 min-h-0 max-h-8" aria-hidden="true" />
          <button type="submit" disabled={busy} className={cn(primaryButton, "mt-5 flex items-center justify-center gap-2 lg:mt-3 lg:h-12 lg:shrink-0")}>
            {busy && <Loader2 className="h-5 w-5 animate-spin" />}{busy ? "Saving..." : "Continue"}
          </button>
          <p className="mt-4 lg:mt-2 text-center text-[11px] leading-relaxed text-muted-foreground"><LegalLinks text={SUBMIT_CONSENT_LINE} /></p>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground lg:hidden">Questions? Call <a href={`tel:${BUSINESS.phoneHref}`} className="font-semibold text-foreground">{BUSINESS.phone}</a></p>
      </section>
    );
  } else if (step === "done") {
    content = (
      <section className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red text-primary-foreground"><Check className="h-11 w-11" strokeWidth={3} /></div>
        <h1 className="mt-6 font-display text-3xl font-extrabold leading-tight">Thank You, {firstName}! Your Cash Offer Is On The Way.</h1>
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">A member of our team will review your property at <span className="font-semibold text-foreground">{address}</span> and reach out shortly. Most homeowners receive their offer within 24 hours.</p>
        <p className="mt-6 text-sm text-muted-foreground">Questions? Call <a href={`tel:${BUSINESS.phoneHref}`} className="font-semibold text-foreground">{BUSINESS.phone}</a></p>
        <Link to={flow.basePath} className="mt-7 inline-flex h-12 items-center justify-center rounded-xl bg-red px-6 font-bold text-primary-foreground">Back To Sell Your House</Link>
      </section>
    );
  } else if (step === "map" && addressComponents) {
    content = (
      <section>
        <QuestionTitle>Did we find your home?</QuestionTitle>
        <p className="mb-5 mt-2 text-sm text-muted-foreground">{address}</p>
        <ClientOnly fallback={<div className="h-64 lg:h-[min(16rem,28svh)] animate-pulse rounded-xl bg-muted" />}><Suspense fallback={<div className="h-64 lg:h-[min(16rem,28svh)] animate-pulse rounded-xl bg-muted" />}><AddressMap lat={addressComponents.lat} lng={addressComponents.lng} /></Suspense></ClientOnly>
        <OptionButtons options={[{ value: "Yes", label: "Yes, that's it" }, { value: "No", label: "No, it's not" }]} value={answers.address_confirmed} disabled={busy} onSelect={(value) => void chooseAnswer("address_confirmed", value, 2, "3")} />
      </section>
    );
  } else if (step === "2") {
    content = renderQuestion("Are You The Owner Of This Property?", [{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }], "is_owner", 2);
  } else if (step === "3") {
    content = renderQuestion("Are You Already Working With A Real Estate Agent?", [{ value: "Yes", label: "Yes" }, { value: "No", label: "No" }], "has_agent", 3);
  } else if (step === "4") {
    content = renderQuestion("What Type Of Property Are You Selling?", ["Single Family", "Townhouse", "Condo", "Mobile Home", "Multi-Family", "Land", "Not Sure"].map((value) => ({ value, label: value })), "property_type", 4);
  } else if (step === "5") {
    content = (
      <section>
        <QuestionTitle>Please Confirm Your Home Details</QuestionTitle>
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div><label htmlFor="bedrooms" className="mb-2 block text-sm font-semibold">Bedrooms</label><input id="bedrooms" type="number" min="0" max="30" step="1" inputMode="numeric" value={numeric.bedrooms} onChange={(event) => setNumeric({ ...numeric, bedrooms: event.target.value })} className={cn(fieldClass, "h-14")} /></div>
          <div><label htmlFor="bathrooms" className="mb-2 block text-sm font-semibold">Bathrooms</label><input id="bathrooms" type="number" min="0" max="30" step="0.5" inputMode="decimal" value={numeric.bathrooms} onChange={(event) => setNumeric({ ...numeric, bathrooms: event.target.value })} className={cn(fieldClass, "h-14")} /></div>
        </div>
        {formError && <p role="alert" className="mt-3 text-sm text-red">{formError}</p>}
        <button type="button" disabled={busy || numeric.bedrooms === "" || numeric.bathrooms === ""} onClick={() => void saveAndAdvance({ bedrooms: Number(numeric.bedrooms), bathrooms: Number(numeric.bathrooms) }, 5)} className={cn(primaryButton, "mt-8")}>Continue</button>
      </section>
    );
  } else if (step === "6") {
    content = renderQuestion("Does Your Property Have A Pool?", ["No", "In-ground", "Above Ground", "Community Pool"].map((value) => ({ value, label: value })), "pool", 6);
  } else if (step === "7") {
    content = (
      <section>
        <QuestionTitle>How Many Covered Parking Spaces Do You Have?</QuestionTitle>
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div><label htmlFor="garage" className="mb-2 block text-sm font-semibold">Garage</label><input id="garage" type="number" min="0" max="30" step="1" inputMode="numeric" value={numeric.garage_spaces} onChange={(event) => setNumeric({ ...numeric, garage_spaces: event.target.value })} className={cn(fieldClass, "h-14")} /></div>
          <div><label htmlFor="carport" className="mb-2 block text-sm font-semibold">Carport</label><input id="carport" type="number" min="0" max="30" step="1" inputMode="numeric" value={numeric.carport_spaces} onChange={(event) => setNumeric({ ...numeric, carport_spaces: event.target.value })} className={cn(fieldClass, "h-14")} /></div>
        </div>
        <button type="button" disabled={busy || numeric.garage_spaces === "" || numeric.carport_spaces === ""} onClick={() => void saveAndAdvance({ garage_spaces: Number(numeric.garage_spaces), carport_spaces: Number(numeric.carport_spaces) }, 7)} className={cn(primaryButton, "mt-8")}>Continue</button>
      </section>
    );
  } else if (step === "8") {
    content = renderQuestion("Is anyone living in the house?", ["Owner occupied", "Tenant occupied", "Vacant"].map((value) => ({ value, label: value })), "occupancy", 8);
  } else if (step === "9") {
    content = renderQuestion("What is the current condition of the property?", ["Excellent", "Good", "Fair", "Poor"].map((value) => ({ value, label: value })), "condition", 9);
  } else if (step === "10" || step === "11") {
    const isAsking = step === "10";
    const field = isAsking ? "asking_price" as const : "best_cash_price" as const;
    const currentStep = isAsking ? 10 : 11;
    const value = numeric[field];
    content = (
      <section>
        <QuestionTitle>{isAsking ? "Asking Price" : "Your Best Price If We Pay Cash & Closing Quickly"}</QuestionTitle>
        <CurrencyField id={field} value={value} error={formError && value === "" ? formError : undefined} onChange={(next) => { setNumeric({ ...numeric, [field]: next }); setFormError(""); }} />
        <button type="button" disabled={busy} onClick={() => {
          if (!value) { setFormError("Enter a price or choose Not sure."); return; }
          void saveAndAdvance({ [field]: Number(value.replace(/\D/g, "")) }, currentStep);
        }} className={cn(primaryButton, "mt-7")}>Continue</button>
        <button type="button" disabled={busy} onClick={() => void saveAndAdvance({ [field]: null }, currentStep)} className="mt-5 w-full text-center text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground">Not sure</button>
      </section>
    );
  } else {
    content = (
      <section>
        <QuestionTitle>What's Your Reason For Selling?</QuestionTitle>
        <OptionButtons options={reasonOptions.map((value) => ({ value, label: value }))} value={answers.sell_reason} disabled={busy} onSelect={(value) => { setAnswers({ ...answers, sell_reason: value }); setFormError(""); }} />
        {answers.sell_reason === "Other" && <div className="mt-4"><label htmlFor="reason-other" className="mb-2 block text-sm font-semibold">Tell Us More (Optional)</label><input id="reason-other" maxLength={300} value={typeof answers.sell_reason_other === "string" ? answers.sell_reason_other : ""} onChange={(event) => setAnswers({ ...answers, sell_reason_other: event.target.value })} className={fieldClass} /></div>}
        {formError && <p role="alert" className="mt-3 text-sm text-red">{formError}</p>}
        <button type="button" disabled={busy} onClick={() => void (async () => {
          if (typeof answers.sell_reason !== "string") { setFormError("Choose your reason for selling."); return; }
          setBusy(true);
          try {
            await completeLead({ data: { ...credentials, patch: { sell_reason: answers.sell_reason as SellerAnswerPatch["sell_reason"] & string, sell_reason_other: typeof answers.sell_reason_other === "string" ? answers.sell_reason_other : null } } });
            goTo("done");
          } catch (error) { setFormError(error instanceof Error ? error.message : "We couldn't submit your answers. Please try again."); }
          finally { setBusy(false); }
        })()} className={cn(primaryButton, "mt-8")}>Submit</button>
      </section>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background lg:h-svh">
      <Nav variant="funnel" />
      <div className="flex min-h-0 flex-1 flex-col pt-16 md:pt-20">
        <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-2">
          <SellerFunnelIllustration step={step} />
          <main className="flex min-h-0 flex-col bg-background lg:h-full lg:items-center lg:overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full min-w-0 max-w-[640px] flex-1 flex-col justify-start self-center px-5 py-7 lg:h-full lg:min-h-0 lg:px-8 lg:py-3">
              <SellerFunnelProgress step={step} compact className="w-full shrink-0" />
              {step === "1" || !credentials ? (
                <>
                  <div className="hidden lg:block flex-grow-[1.4] basis-0 min-h-0 max-h-8" aria-hidden="true" />
                  {resuming ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Restoring your answers...</div> : content}
                  {formError && <p role="alert" className="mt-4 text-sm text-red">{formError}</p>}
                </>
              ) : (
                <>
                  <div ref={backSpacerRef} data-seller-back-spacer className="hidden lg:block shrink-0" aria-hidden="true" />
                  {step !== "done" && credentials ? (
                    <div ref={backRowRef} data-seller-back className="mb-5 flex shrink-0">
                      <button type="button" onClick={goBack} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Back</button>
                    </div>
                  ) : (
                    <div ref={backRowRef} data-seller-back className="mb-5 hidden h-[20px] shrink-0 lg:block" aria-hidden="true" />
                  )}
                  {resuming ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Restoring your answers...</div> : content}
                  {formError && !["5", "10", "11", "12"].includes(step) && <p role="alert" className="mt-4 text-sm text-red">{formError}</p>}
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

// Keep server-function call sites uniform while preserving TanStack's useServerFn hook contract.
import { useServerFn } from "@tanstack/react-start";
function useServerFnCompat<T>(serverFn: T): T {
  return useServerFn(serverFn as never) as T;
}
