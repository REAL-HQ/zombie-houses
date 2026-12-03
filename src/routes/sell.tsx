import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { AddressAutocomplete } from "@/components/sell/AddressAutocomplete";
import { captureSellerAttribution, type AddressComponents } from "@/lib/seller-funnel";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Star } from "lucide-react";
import logoAE from "@/assets/logo-ae.png";
import logoDIY from "@/assets/logo-diy.png";
import logoFYI from "@/assets/logo-fyi.png";
import logoHGTV from "@/assets/logo-hgtv.png";
import logoHulu from "@/assets/logo-hulu.png";
import logoTampa from "@/assets/logo-tampabay.png";
import recent1 from "@/assets/recent-1.jpg";
import recent2 from "@/assets/recent-2.jpg";
import recent3 from "@/assets/recent-3.jpg";
import recent4 from "@/assets/recent-4.jpg";
import recent5 from "@/assets/recent-5.jpg";
import recent6 from "@/assets/recent-6.jpg";
import heroSkyline from "@/assets/hero-skyline.svg";
import greyHouse from "@/assets/hero-grey-house.svg";
import tealHouse from "@/assets/hero-teal-house.svg";
import whiteHouse from "@/assets/hero-white-house.svg";
import bubbleSold from "@/assets/hero-bubble-sold.png";
import bubbleFsbo from "@/assets/hero-bubble-fsbo.png";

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
  const navigate = useNavigate();
  const [address, setAddress] = useState("");
  const [addressComponents, setAddressComponents] = useState<AddressComponents | null>(null);

  useEffect(() => {
    captureSellerAttribution(window.location.search, window.location.href, document.referrer, window.sessionStorage);
  }, []);

  const startFunnel = () => {
    const current = new URLSearchParams(window.location.search);
    void navigate({
      to: "/sell/details",
      search: {
        address,
        address_line1: addressComponents?.line1,
        city: addressComponents?.city,
        state: addressComponents?.state,
        postcode: addressComponents?.postcode,
        county: addressComponents?.county,
        lat: addressComponents?.lat.toString(),
        lng: addressComponents?.lng.toString(),
        address_provider: addressComponents?.provider,
        address_place_id: addressComponents?.osm_id,
        step: "1",
        utm_source: current.get("utm_source") ?? undefined,
        utm_medium: current.get("utm_medium") ?? undefined,
        utm_campaign: current.get("utm_campaign") ?? undefined,
        utm_term: current.get("utm_term") ?? undefined,
        utm_content: current.get("utm_content") ?? undefined,
        gclid: current.get("gclid") ?? undefined,
        fbclid: current.get("fbclid") ?? undefined,
        ref: current.get("ref") ?? undefined,
      },
    });
  };

  return (
    <SiteLayout>
      <div className="flex flex-col bg-[#e9f5f6] md:h-[calc(100svh-5rem)] md:min-h-[560px]">
      <main className="relative z-10 flex shrink-0 items-start justify-center px-4 pt-10 pb-2 md:pt-[clamp(8px,2.4vh,28px)] md:pb-0">
        <div className="w-full max-w-6xl">
            <section className="text-center animate-in fade-in duration-500 mx-auto">
              <h1 className="text-3xl md:text-[clamp(30px,5.4vh,60px)] font-extrabold leading-tight text-red whitespace-nowrap text-center font-display">
                Cash In 3 Days For Your House.
              </h1>
              <p className="mt-4 md:mt-[clamp(2px,0.9vh,16px)] text-muted-foreground text-lg md:text-[clamp(14px,2.1vh,20px)] whitespace-nowrap text-center">
                Get A Free Cash Offer On Your House Regardless Of Location, Condition, Size, Price &amp; Equity
              </p>
              <p className="mt-2 md:mt-[clamp(1px,0.4vh,8px)] text-muted-foreground text-lg md:text-[clamp(14px,2.1vh,20px)] whitespace-nowrap text-center">
                <span className="font-bold">NO Commissions! NO Repairs! NO Listing Fees! NO Hassles!</span>{" "}
                Simply Our Cash For Your House In 3 Days
              </p>

              <div className="max-w-2xl mx-auto">
                <AddressAutocomplete
                  value={address}
                  onChange={setAddress}
                  onSelect={setAddressComponents}
                  showIcon
                  inputClassName="h-14 md:h-[clamp(40px,5.4vh,56px)] border-2 bg-white pl-12 text-base shadow-sm"
                />

                <button
                  disabled={address.trim().length < 4}
                  onClick={startFunnel}
                  className="mt-4 md:mt-[clamp(8px,1.6vh,16px)] w-full rounded-lg bg-red text-white py-4 md:py-[clamp(6px,1.5vh,16px)] px-6 shadow-[0_6px_0_0_color-mix(in_oklab,var(--red)_60%,transparent)] hover:brightness-110 active:translate-y-[2px] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="text-2xl md:text-[clamp(18px,2.9vh,24px)] font-bold leading-tight">
                    → Get A FREE Cash Offer ←
                  </div>
                  <div className="text-sm md:text-[clamp(11px,1.6vh,14px)] font-normal opacity-90 mt-1">
                    Our Service Is 100% FREE! No Strings Attached.
                  </div>
                </button>
              </div>

              <p className="mt-8 md:mt-[clamp(10px,2.4vh,28px)] text-base md:text-[clamp(14px,2.6vh,24px)] font-extrabold italic leading-snug whitespace-nowrap text-center">
                <span className="text-red">Over 1,000 Homeowners Have Successfully Sold Their Homes</span>{" "}
                <span className="text-foreground not-italic">As-Is With Our Team Since 2005</span>
              </p>
            </section>
        </div>
      </main>

          <section
            aria-hidden="true"
            className="relative z-0 w-full overflow-hidden bg-cover bg-bottom bg-no-repeat md:min-h-0 md:flex-1 md:[container-type:size] md:-mt-[var(--sky-lift)] md:[--sky-lift:clamp(40px,12vh,110px)]"
            style={{ backgroundImage: `url(${heroSkyline})` }}
          >
            <div
              className="flex w-full flex-col items-stretch px-[10px] pt-3 md:absolute md:inset-x-0 md:bottom-0 md:flex-row md:items-end md:pt-0 md:[--u:min(1.2px,calc(100cqw/1440),calc((100cqh-var(--sky-lift))/380))]"
            >
              <div className="hidden md:flex md:w-[21.2%] flex-col items-center justify-end px-[5px] md:pb-[calc(var(--u)*10)]">
                <img src={greyHouse} alt="" className="block md:w-[calc(var(--u)*281)] max-w-full" />
              </div>
              <div className="flex w-full md:w-[28.7%] flex-col items-center justify-end px-[5px]">
                <img src={bubbleSold} alt="" className="block max-w-[calc(100%-40px)] md:max-w-none md:w-[calc(var(--u)*357)] md:mb-[calc(var(--u)*-30)]" />
                <img src={tealHouse} alt="" className="relative block w-[calc(100%+50px)] -ml-[50px] max-w-none md:w-[calc(var(--u)*447)] md:ml-[calc(var(--u)*-50)]" />
              </div>
              <div className="flex w-full md:w-[29.2%] flex-col items-center justify-end px-[5px]">
                <img src={bubbleFsbo} alt="" className="block max-w-[calc(100%-40px)] md:max-w-none md:w-[calc(var(--u)*364)] md:mb-[calc(var(--u)*-20)]" />
                <img src={whiteHouse} alt="" className="relative block w-full md:w-[calc(var(--u)*404)]" />
              </div>
              <div className="hidden md:flex md:w-[21%] flex-col items-center justify-end px-[5px] md:pb-[calc(var(--u)*10)]">
                <img src={greyHouse} alt="" className="block md:w-[calc(var(--u)*288)] max-w-full" />
              </div>
            </div>
          </section>
          <section className="w-full shrink-0 bg-[hsl(0_0%_15%)] py-0">
            <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-wrap items-center justify-between gap-6">
              <p className="text-white/90 font-bold tracking-widest text-sm md:text-base shrink-0">
                FOUNDERS SEEN ON
              </p>
              <div className="flex flex-1 items-center justify-between gap-4 md:gap-6 min-w-0">
                {[
                  { src: logoAE, alt: "A&E" },
                  { src: logoDIY, alt: "DIY Network" },
                  { src: logoFYI, alt: "FYI" },
                  { src: logoHGTV, alt: "HGTV" },
                  { src: logoHulu, alt: "Hulu" },
                  { src: logoTampa, alt: "Tampa Bay Times" },
                ].map((logo) => (
                  <div
                    key={logo.alt}
                    className="flex items-center justify-center h-16 md:h-[clamp(48px,8vh,96px)] w-[15%] min-w-[72px] max-w-[140px]"
                  >
                    <img
                      src={logo.src}
                      alt={logo.alt}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>
                ))}
              </div>
            </div>
          </section>
      </div>

          <section className="w-full bg-background py-16 md:py-24">
            <div className="max-w-6xl mx-auto px-4 md:px-8 text-center">
              <p className="text-red font-bold tracking-wide uppercase">How It Works</p>
              <h2 className="mt-3 text-3xl md:text-5xl font-extrabold text-foreground leading-tight font-display">
                3 Simple Steps <span className="text-red">To Sell Your Home.</span>
              </h2>

              <p className="mt-4 text-muted-foreground text-lg max-w-2xl mx-auto">
                No repairs, no commissions, no hassles. Get cash for your house in 3 days.
              </p>

              <div className="mt-12 grid md:grid-cols-3 gap-8">
                {[
                  {
                    n: "1",
                    title: "Tell Us About Your Home",
                    desc: "Enter your property address and a few quick details. Takes less than 60 seconds.",
                  },
                  {
                    n: "2",
                    title: "Get Your Cash Offer",
                    desc: "We review your property and send you a fair, no-obligation cash offer within 24 hours.",
                  },
                  {
                    n: "3",
                    title: "Close & Get Paid",
                    desc: "Pick your closing date. We handle everything and put cash in your hand in as little as 3 days.",
                  },
                ].map((s) => (
                  <div key={s.n} className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 rounded-full bg-red text-white flex items-center justify-center text-3xl font-extrabold font-display shadow-[0_6px_0_0_color-mix(in_oklab,var(--red)_60%,transparent)]">
                      {s.n}
                    </div>
                    <h3 className="mt-6 text-xl md:text-2xl font-extrabold text-foreground font-display">
                      {s.title}
                    </h3>
                    <p className="mt-3 text-muted-foreground text-base leading-relaxed max-w-xs">
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="w-full bg-muted py-12 md:py-16">
            <div className="max-w-6xl mx-auto px-4 md:px-8">
              <p className="text-center text-red font-bold tracking-wide uppercase">
                Real Clients. Real Testimonials.
              </p>
              <h2 className="mt-3 text-3xl md:text-5xl font-extrabold text-center text-foreground leading-tight font-display">
                What Other Happy Sellers
                <br />
                Are Saying About Their Experience
              </h2>
              <p className="mt-4 text-center text-muted-foreground text-lg">
                See Why Over 1000 Florida Home Owners Have Trusted Zombie Houses
              </p>

              <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    name: "Marc P.",
                    quote:
                      "I am a lender and my dealings with Zombie House Buyers has been a good experience. They give me updates on the properties that I loan on and have performed as agreed.",
                  },
                  {
                    name: "Gigi G.",
                    quote:
                      "I have known and worked with Dolmar on and off for about 15 years, he has shown to be honest and has integrity and does what he says he will do.",
                  },
                  {
                    name: "Olivia C.",
                    quote:
                      "I'm a real estate agent, and Zombie House Buyers is one of my top clients for purchasing homes that are difficult to sell because of their condition. The last house I sold them was a property most buyers were walking away from. It was a severely distressed hoarder house filled with roaches, paraphernalia, and decades of clutter. When I brought the deal to them, the Zombie House Buyer Team stepped in, handled the situation, and closed in just days.",
                  },
                  {
                    name: "Marlon Smith",
                    quote:
                      "From start to finish, the entire process was smooth, organized, and professional. Dolmar was hands-on throughout the deal, always available to answer questions, provide guidance, and make sure each step was handled correctly. His knowledge of the wholesaling process and his ability to break things down clearly gave me confidence, especially as a first-time wholesaler. I highly recommend Dolmar Cross and his team.",
                  },
                  {
                    name: "Alicia & Barbara",
                    quote:
                      "Working with Dolmar Cross as his preferred title company has truly been a pleasure. Dolmar consistently demonstrates professionalism, integrity, and a genuine commitment to ensuring efficient transactions for everyone involved. Partnering with Dolmar means partnering with someone who brings positivity and exceptional skill and proficiency to every closing. We value our partnership with Dolmar and appreciate the trust he places in us. We look forward to many more successful transactions together.",
                  },
                ].map((t) => (
                  <Card key={t.name} className="p-6 bg-card flex flex-col gap-3 border-2">
                    <div className="flex items-center gap-1 text-red">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-5 h-5 fill-current" />
                      ))}
                    </div>
                    <p className="font-bold text-foreground text-lg">{t.name}</p>
                    <p className="text-muted-foreground text-sm leading-relaxed">{t.quote}</p>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          <section className="w-full bg-white py-12 md:py-16">
            <div className="max-w-[1600px] mx-auto px-4 md:px-6">
              <h2 className="text-3xl md:text-5xl font-extrabold text-center text-foreground mb-10 font-display">
                Recent Purchases
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {[recent1, recent2, recent3, recent4, recent5, recent6].map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Recent purchase ${i + 1}`}
                    loading="lazy"
                    className="w-full h-auto"
                  />
                ))}
              </div>
            </div>
          </section>
    </SiteLayout>
  );
}
