// /offers/details must reuse /sell's funnel steps and phone-only header, never fork them.
import { createFileRoute } from "@tanstack/react-router";
import { zodValidator } from "@tanstack/zod-adapter";
import { SellerFunnel } from "@/components/sell/funnel/SellerFunnel";
import { offersPageHead, sellerFunnelSearchSchema } from "@/lib/seller-flow";

export const Route = createFileRoute("/offers_/details")({
  validateSearch: zodValidator(sellerFunnelSearchSchema),
  head: () => offersPageHead(true),
  component: OffersDetailsPage,
});

function OffersDetailsPage() {
  return <SellerFunnel search={Route.useSearch()} basePath="/offers" />;
}
