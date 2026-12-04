import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { sellerFunnelSearchSchema } from "@/lib/seller-flow";
import { SellerFunnel } from "@/components/sell/funnel/SellerFunnel";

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
