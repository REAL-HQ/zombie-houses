import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { SellLandingPage } from "@/components/sell/SellLandingPage";

export const Route = createFileRoute("/sell")({
  head: () => ({
    meta: [
      { title: "Sell Your Home Fast | Zombie Houses" },
      {
        name: "description",
        content:
          "We buy houses in any condition. No repairs. No commissions. Cash offer in 24 hours. Close on your timeline.",
      },
      { property: "og:title", content: "Sell Your Home Fast | Zombie Houses" },
      { property: "og:description", content: "Cash offer in 24 hours. Any condition." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellPage,
});

function SellPage() {
  return <SiteLayout><SellLandingPage /></SiteLayout>;
}
