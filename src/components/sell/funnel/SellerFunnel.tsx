import { ClientOnly, Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, Loader2 } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";
import logo from "@/assets/zombie-houses-logo.png";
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
  SELLER_LEAD_SESSION_KEY,
  type AddressComponents,
  type SellerAnswerKey,
  type SellerAnswerPatch,
  type SellerAnswerValue,
  type SellerAnswers,
  type SellerContact,
} from "@/lib/seller-funnel";
import { completeSellerLead, createSellerLead, getSellerLeadProgress, updateSellerLead } from "@/lib/seller-funnel.functions";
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

const timelineOptions = [
  { value: "asap", label: "ASAP" },
  { value: "1_3_months", label: "1-3 mo." },
  { value: "3_6_months", label: "3-6 mo." },
  { value: "6_12_months", label: "6-12 mo." },
] as const;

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
    <div className="mt-8 space-y-3">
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

export function SellerFunnel({ search }: { search: SellerFunnelSearch }) {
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
  const [numeric, setNumeric] = useState({ bedrooms: "", bathrooms: "", garage_spaces: "0", carport_spaces: "0", asking_price: "", best_cash_price: "" });

  useEffect(() => {
    captureSellerAttribution(window.location.search, window.location.href, document.referrer, window.sessionStorage);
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
      void navigate({ to: "/sell/details", search: { step: "1" }, replace: true });
    }).finally(() => setResuming(false));
  }, []);

  const goTo = (nextStep: string, replace = false) => {
    if (!credentials) {
      void navigate({ to: "/sell/details", search: { ...search, step: nextStep }, replace });
      return;
    }
    void navigate({ to: "/sell/details", search: { lead: credentials.leadId, step: nextStep }, replace });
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
        attribution: readSellerAttribution(window.sessionStorage),
        company,
      } });
      const nextCredentials = { leadId: result.leadId, token: result.token };
      window.sessionStorage.setItem(SELLER_LEAD_SESSION_KEY, JSON.stringify(nextCredentials));
      setCredentials(nextCredentials);
      setFirstName(parsed.data.first_name);
      void navigate({ to: "/sell/details", search: { lead: result.leadId, step: "2" } });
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
      <h1 className="font-display text-2xl font-bold leading-tight lg:text-3xl">{title}</h1>
      <OptionButtons options={options} value={answers[key]} disabled={busy} onSelect={(value) => void chooseAnswer(key, value, currentStep, String(currentStep + 1))} />
    </section>
  );

  let content: React.ReactNode;
  if (step === "1" || !credentials) {
    content = (
      <section>
        <h1 data-seller-title className="font-display text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] lg:whitespace-nowrap lg:text-[clamp(24px,1.9vw,30px)]">Get Your FREE Cash Offer In 7 Minutes</h1>
        <p className="mt-2 text-sm text-muted-foreground md:text-base lg:mt-1 lg:text-sm">A few quick questions about your property, then you're done.</p>
        <form noValidate onSubmit={(event) => void submitContact(event)} className="mt-5 rounded-2xl border border-black/5 bg-[#f5f6f7] p-5 md:p-6 lg:mt-3 lg:p-4">
          <div>
            <label htmlFor="seller-address" className="mb-1.5 lg:mb-1 block text-xs font-semibold text-foreground">Property Address</label>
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
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-2.5 lg:gap-2.5">
            <div>
              <label htmlFor="first-name" className="mb-1.5 lg:mb-1 block text-xs font-semibold">First Name</label>
              <input id="first-name" autoComplete="given-name" value={contact.first_name} onChange={(event) => setContact({ ...contact, first_name: event.target.value })} onBlur={() => validateContactField("first_name")} aria-invalid={Boolean(errors.first_name)} className={fieldClass} />
              <FieldError id="first-name-error" message={errors.first_name} />
            </div>
            <div>
              <label htmlFor="last-name" className="mb-1.5 lg:mb-1 block text-xs font-semibold">Last Name</label>
              <input id="last-name" autoComplete="family-name" value={contact.last_name} onChange={(event) => setContact({ ...contact, last_name: event.target.value })} onBlur={() => validateContactField("last_name")} aria-invalid={Boolean(errors.last_name)} className={fieldClass} />
              <FieldError id="last-name-error" message={errors.last_name} />
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-2.5 lg:gap-2.5">
            <div>
              <label htmlFor="seller-email" className="mb-1.5 lg:mb-1 block text-xs font-semibold">Email</label>
              <input id="seller-email" type="email" autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} onBlur={() => validateContactField("email")} aria-invalid={Boolean(errors.email)} className={fieldClass} />
              <FieldError id="seller-email-error" message={errors.email} />
            </div>
            <div>
              <label htmlFor="seller-phone" className="mb-1.5 lg:mb-1 block text-xs font-semibold">Mobile Phone</label>
              <input id="seller-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(813) 555-0123" value={contact.phone} onChange={(event) => setContact({ ...contact, phone: nextPhoneValue(contact.phone, event.target.value, event.target.selectionStart) })} onBlur={() => validateContactField("phone")} aria-invalid={Boolean(errors.phone)} className={fieldClass} />
              <FieldError id="seller-phone-error" message={errors.phone} />
            </div>
          </div>
          <fieldset className="mt-5 lg:mt-3">
            <legend className="mb-2 text-xs font-semibold">How soon are you looking to sell?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {timelineOptions.map((option) => (
                <button key={option.value} type="button" aria-pressed={contact.timeline === option.value} onClick={() => { setContact({ ...contact, timeline: option.value }); setErrors((current) => ({ ...current, timeline: undefined })); }} className={cn("h-10 lg:h-9 rounded-full border px-2 text-sm font-semibold transition-colors", contact.timeline === option.value ? "border-red bg-red text-primary-foreground" : "border-black/15 bg-white text-foreground hover:border-red")}>{option.label}</button>
              ))}
            </div>
            <FieldError id="timeline-error" message={errors.timeline} />
          </fieldset>
          <div className="mt-5 flex items-start gap-3 lg:mt-3 lg:gap-2">
            <Checkbox id="seller-sms-consent" checked={smsOptIn} onCheckedChange={(checked) => setSmsOptIn(checked === true)} className="mt-0.5 h-5 w-5 border-black/25 data-[state=checked]:border-red data-[state=checked]:bg-red" />
            <div>
              <label htmlFor="seller-sms-consent" className="cursor-pointer text-xs font-medium leading-relaxed text-foreground lg:text-[13px] lg:leading-snug">{SMS_CONSENT_LABEL} <span className="font-normal text-muted-foreground">(Optional)</span></label>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground lg:mt-1 lg:text-[11px] lg:leading-snug">{SMS_CONSENT_DISCLOSURE.split("View our Terms and Privacy Policy.")[0]}View our <Link to="/terms" target="_blank" rel="noreferrer" className="underline">Terms</Link> and <Link to="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</Link>.</p>
            </div>
          </div>
          <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor="seller-company">Company</label><input id="seller-company" tabIndex={-1} autoComplete="off" value={company} onChange={(event) => setCompany(event.target.value)} /></div>
          <button type="submit" disabled={busy} className={cn(primaryButton, "mt-5 flex items-center justify-center gap-2 lg:mt-3 lg:h-12")}>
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
        <Link to="/sell" className="mt-7 inline-flex h-12 items-center justify-center rounded-xl bg-red px-6 font-bold text-primary-foreground">Back To Sell Your House</Link>
      </section>
    );
  } else if (step === "map" && addressComponents) {
    content = (
      <section>
        <h1 className="font-display text-2xl font-bold lg:text-3xl">Did we find your home?</h1>
        <p className="mb-5 mt-2 text-sm text-muted-foreground">{address}</p>
        <ClientOnly fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}><Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}><AddressMap lat={addressComponents.lat} lng={addressComponents.lng} /></Suspense></ClientOnly>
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
        <h1 className="font-display text-2xl font-bold lg:text-3xl">Please Confirm Your Home Details</h1>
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
        <h1 className="font-display text-2xl font-bold lg:text-3xl">How Many Covered Parking Spaces Do You Have?</h1>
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
        <h1 className="font-display text-2xl font-bold leading-tight lg:text-3xl">{isAsking ? "Asking Price" : "Your Best Price If We Pay Cash & Closing Quickly"}</h1>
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
        <h1 className="font-display text-2xl font-bold lg:text-3xl">What's Your Reason For Selling?</h1>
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
      <header className="relative z-20 shrink-0 border-b border-black/5 bg-white">
        <div className="flex h-16 items-center justify-between gap-4 px-5 lg:hidden">
          <Link to="/sell" aria-label="Back to Sell Your House" className="shrink-0">
            <img src={logo} alt="Zombie Houses" className="h-9 w-auto" />
          </Link>
          <a href={`tel:${BUSINESS.phoneHref}`} className="shrink-0 text-xs font-medium text-muted-foreground sm:text-sm">Questions? <span className="font-bold text-foreground">{BUSINESS.phone}</span></a>
        </div>
        <div className="px-5 pb-3 lg:hidden">
          <SellerFunnelProgress step={step} compact className="w-full" />
        </div>
        <div className="hidden h-16 items-center gap-6 px-6 lg:grid lg:grid-cols-[1fr_minmax(280px,560px)_1fr] xl:px-8">
          <Link to="/sell" aria-label="Back to Sell Your House" className="justify-self-start">
            <img src={logo} alt="Zombie Houses" className="h-10 w-auto" />
          </Link>
          <SellerFunnelProgress step={step} compact className="w-full max-w-[560px]" />
          <a href={`tel:${BUSINESS.phoneHref}`} className="justify-self-end whitespace-nowrap text-sm font-medium text-muted-foreground">Questions? <span className="font-bold text-foreground">{BUSINESS.phone}</span></a>
        </div>
      </header>
      <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-2">
        <SellerFunnelIllustration step={step} />
        <main className="bg-background lg:min-h-0 lg:overflow-y-auto">
          <div className={`mx-auto flex min-h-full w-full max-w-[560px] flex-col px-5 py-7 lg:px-8 ${step === "1" || !credentials ? "justify-start lg:py-5" : "justify-center lg:py-6"}`}>
            {step !== "1" && step !== "done" && credentials && <button type="button" onClick={goBack} className="mb-5 inline-flex w-fit items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Back</button>}
            {resuming ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Restoring your answers...</div> : content}
            {formError && !["1", "5", "10", "11", "12"].includes(step) && <p role="alert" className="mt-4 text-sm text-red">{formError}</p>}
          </div>
        </main>
      </div>
    </div>
  );
}

// Keep server-function call sites uniform while preserving TanStack's useServerFn hook contract.
import { useServerFn } from "@tanstack/react-start";
function useServerFnCompat<T>(serverFn: T): T {
  return useServerFn(serverFn as never) as T;
}
