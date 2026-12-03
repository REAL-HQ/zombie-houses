import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import type { AddressComponents } from "@/lib/seller-funnel";
import { cn } from "@/lib/utils";

type PhotonProperties = {
  housenumber?: string;
  street?: string;
  name?: string;
  city?: string;
  state?: string;
  postcode?: string;
  county?: string;
  countrycode?: string;
  layer?: string;
  osm_id?: string | number;
};

type PhotonFeature = {
  properties?: PhotonProperties;
  geometry?: { coordinates?: [number, number] };
};

export type AddressSuggestion = {
  display: string;
  components: AddressComponents;
  layer: string;
};

export interface AddressProvider {
  search(query: string, signal: AbortSignal): Promise<AddressSuggestion[]>;
}

function displayLine(properties: PhotonProperties, typedText: string): string {
  let houseNumber = properties.housenumber?.trim() ?? "";
  if (!houseNumber) {
    const typedNumber = /^\s*(\d+[A-Za-z]?)\s/.exec(typedText)?.[1];
    if (typedNumber) houseNumber = typedNumber;
  }
  const street = properties.street ?? properties.name ?? "";
  return `${houseNumber ? `${houseNumber} ` : ""}${street}, ${properties.city ?? ""}, ${properties.state ?? ""} ${properties.postcode ?? ""}`
    .replace(/\s+,/g, ",")
    .replace(/,\s*,/g, ",")
    .trim();
}

const photonProvider: AddressProvider = {
  async search(query, signal) {
    const params = new URLSearchParams({
      q: query,
      limit: "6",
      lang: "en",
      lat: "27.95",
      lon: "-82.46",
      bbox: "-125,24,-66,50",
    });
    const response = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, { signal });
    if (!response.ok) throw new Error("Address suggestions are unavailable.");
    const body = (await response.json()) as { features?: PhotonFeature[] };
    return (body.features ?? [])
      .filter((feature) => feature.properties?.countrycode === "US")
      .map((feature) => {
        const properties = feature.properties ?? {};
        const [lng, lat] = feature.geometry?.coordinates ?? [0, 0];
        return {
          display: displayLine(properties, query),
          layer: properties.layer ?? "",
          components: {
            line1: `${properties.housenumber ? `${properties.housenumber} ` : ""}${properties.street ?? properties.name ?? ""}`.trim(),
            city: properties.city ?? "",
            state: properties.state ?? "",
            postcode: properties.postcode ?? "",
            county: properties.county ?? "",
            lat,
            lng,
            provider: "photon" as const,
            osm_id: String(properties.osm_id ?? ""),
          },
        };
      })
      .filter((suggestion) => suggestion.display.length > 5)
      .sort((a, b) => Number(b.layer === "house") - Number(a.layer === "house"));
  },
};

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSelect: (components: AddressComponents | null) => void;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  showIcon?: boolean;
  id?: string;
  name?: string;
  onBlur?: () => void;
  provider?: AddressProvider;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

// Google Places Autocomplete (paid key: VITE_GOOGLE_MAPS_KEY) can improve rooftop and
// house-number coverage later. Implement AddressProvider to swap it without changing forms.
export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  className,
  inputClassName,
  placeholder = "Enter Your Property Address...",
  showIcon = false,
  id,
  name,
  onBlur,
  provider = photonProvider,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Props) {
  const generatedId = useId();
  const inputId = id ?? `address-${generatedId}`;
  const listboxId = `${inputId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const searchEnabledRef = useRef(false);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchEnabledRef.current) return;
    if (value.trim().length < 4) {
      requestRef.current?.abort();
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setLoading(true);
      try {
        const results = await provider.search(value.trim(), controller.signal);
        if (controller.signal.aborted) return;
        setSuggestions(results);
        setActiveIndex(-1);
        setOpen(true);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSuggestions([]);
        setOpen(false);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [value, provider]);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  useEffect(() => () => requestRef.current?.abort(), []);

  const choose = (suggestion: AddressSuggestion) => {
    searchEnabledRef.current = false;
    let components = suggestion.components;
    const display = suggestion.display;
    if (!components.line1.match(/^\d/)) {
      const typedNumber = /^\s*(\d+[A-Za-z]?)\s/.exec(value)?.[1];
      if (typedNumber) {
        components = { ...components, line1: `${typedNumber} ${components.line1}`.trim() };
      }
    }
    onChange(display);
    onSelect(components);
    setOpen(false);
    setSuggestions([]);
    setActiveIndex(-1);
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {showIcon && <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-red z-10 pointer-events-none" />}
      <input
        id={inputId}
        name={name}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={open && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          searchEnabledRef.current = true;
          onChange(event.target.value);
          onSelect(null);
        }}
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open && suggestions.length) setOpen(true);
            setActiveIndex((current) => Math.min(current + 1, suggestions.length - 1));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((current) => Math.max(current - 1, 0));
          } else if (event.key === "Enter" && open && activeIndex >= 0 && suggestions[activeIndex]) {
            event.preventDefault();
            choose(suggestions[activeIndex]);
          } else if (event.key === "Escape") {
            setOpen(false);
            setActiveIndex(-1);
          }
        }}
        className={cn(
          "flex h-12 w-full rounded-lg border border-input bg-white px-3 py-1 text-base text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring md:text-sm",
          showIcon && "pl-12",
          inputClassName,
        )}
      />
      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-black/10 bg-white text-left shadow-xl">
          <ul id={listboxId} role="listbox" aria-label="Address suggestions" className="max-h-72 overflow-y-auto">
            {suggestions.map((suggestion, index) => (
              <li
                id={`${listboxId}-${index}`}
                key={`${suggestion.components.osm_id}-${suggestion.display}`}
                role="option"
                aria-selected={index === activeIndex}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(suggestion)}
                onMouseEnter={() => setActiveIndex(index)}
                className={cn("cursor-pointer px-4 py-3 text-sm text-foreground", index === activeIndex ? "bg-muted" : "bg-white")}
              >
                {suggestion.display}
              </li>
            ))}
          </ul>
          <p className="border-t border-black/5 px-4 py-2 text-[10px] text-muted-foreground">© OpenStreetMap contributors</p>
        </div>
      )}
      {loading && <span className="sr-only" role="status">Loading address suggestions</span>}
    </div>
  );
}
