import { fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { SELLER_ATTRIBUTION_KEY, type SellerAttribution } from "./seller-funnel";

export type SellerBasePath = "/sell" | "/offers";

export function sellerFlow(basePath: SellerBasePath = "/sell") {
  return {
    basePath,
    detailsPath: basePath === "/offers" ? "/offers/details" as const : "/sell/details" as const,
    source: basePath === "/offers" ? "offers" as const : "sell_funnel" as const,
    attributionKey: basePath === "/offers" ? `${SELLER_ATTRIBUTION_KEY}_offers` : SELLER_ATTRIBUTION_KEY,
  };
}

export function sellerLeadAttribution(basePath: SellerBasePath, attribution: SellerAttribution, pageUrl: string) {
  const flow = sellerFlow(basePath);
  let landingPage = attribution.landing_page ?? null;
  if (basePath === "/offers") {
    try {
      const url = new URL(landingPage ?? "");
      if (url.pathname !== "/offers" && url.pathname !== "/offers/details") landingPage = null;
    } catch { landingPage = null; }
    if (!landingPage) {
      const url = new URL(pageUrl);
      url.pathname = "/offers";
      landingPage = url.href;
    }
  }
  return { source: flow.source, landing_page: landingPage };
}

export function offersPageHead(details = false) {
  const title = details ? "Your Cash Offer Details | Zombie Houses" : "Get A Cash Offer For Your House | Zombie Houses";
  const description = details ? "Answer a few quick questions about your property and request your free cash offer." : "Sell your house in any condition with a free, no-obligation cash offer from Zombie Houses.";
  return { meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] };
}

export const sellerFunnelSearchSchema = z.object({
  address: z.string().optional(),
  address_line1: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postcode: z.coerce.string().optional(),
  county: z.string().optional(),
  lat: z.coerce.string().optional(),
  lng: z.coerce.string().optional(),
  address_provider: z.string().optional(),
  address_place_id: z.coerce.string().optional(),
  lead: z.string().optional(),
  step: fallback(z.coerce.string(), "1").default("1"),
  utm_source: z.string().optional(),
  utm_medium: z.string().optional(),
  utm_campaign: z.string().optional(),
  utm_term: z.string().optional(),
  utm_content: z.string().optional(),
  gclid: z.string().optional(),
  fbclid: z.string().optional(),
  ref: z.string().optional(),
});

