import { createFileRoute } from "@tanstack/react-router";
import { fallback, zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";
import { SellerFunnel } from "@/components/sell/funnel/SellerFunnel";

const sellerFunnelSearchSchema = z.object({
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

export const Route = createFileRoute("/sell_/details")({
  validateSearch: zodValidator(sellerFunnelSearchSchema),
  head: () => ({
    meta: [
      { title: "Get Your Free Cash Offer | Zombie Houses" },
      { name: "description", content: "Answer a few quick questions about your property and request a free, no-obligation cash offer from Zombie Houses." },
      { property: "og:title", content: "Get Your Free Cash Offer | Zombie Houses" },
      { property: "og:description", content: "Tell us about your property and request a free cash offer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellerDetailsPage,
});

function SellerDetailsPage() {
  const search = Route.useSearch();
  return <SellerFunnel search={search} />;
}
