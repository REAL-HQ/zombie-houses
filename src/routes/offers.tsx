// /offers must mirror /sell except the phone-only header; never fork the shared body.
import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { SellLandingPage } from "@/components/sell/SellLandingPage";
import { offersPageHead } from "@/lib/seller-flow";

export const Route = createFileRoute("/offers")({
  head: () => offersPageHead(),
  component: OffersPage,
});

function OffersPage() {
  return <SiteLayout navVariant="funnel"><SellLandingPage basePath="/offers" /></SiteLayout>;
}
