import { useEffect, useState } from "react";
import heroSkyline from "@/assets/hero-skyline.svg";
import tealHouse from "@/assets/hero-teal-house.svg";
import bubbleSold from "@/assets/hero-bubble-sold.png";
import { bulletsForStep, type PanelBullet } from "./funnel-panel-copy";

function BulletCards({ bullets }: { bullets: PanelBullet[] }) {
  return (
    <ul className="flex min-h-0 flex-1 flex-col justify-start gap-2 overflow-visible pb-8 [@media(min-width:1024px)_and_(max-height:760px)]:gap-1.5 [@media(min-width:1024px)_and_(max-height:760px)]:pb-6">
      {bullets.map((bullet, index) => {
        const Icon = bullet.icon;
        return (
          <li
            key={bullet.title}
            data-seller-first-card={index === 0 ? "" : undefined}
            className="flex items-start gap-3 rounded-2xl bg-white px-3 py-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)] ring-1 ring-black/5 [@media(min-width:1024px)_and_(max-height:760px)]:py-2"
          >
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red text-white">
              <Icon className="h-4 w-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[15px] font-extrabold leading-tight text-foreground">{bullet.title}</p>
              <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{bullet.line}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SellerFunnelIllustration({ step }: { step: string }) {
  const [shownStep, setShownStep] = useState(step);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (step === shownStep) return;
    setVisible(false);
    const timer = window.setTimeout(() => {
      setShownStep(step);
      setVisible(true);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [step, shownStep]);

  const bullets = bulletsForStep(shownStep);

  return (
    <aside
      aria-label="Why sell with Zombie Houses"
      className="relative hidden overflow-hidden bg-[#e9f5f6] lg:flex lg:flex-col"
    >
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-bottom bg-no-repeat"
        style={{
          backgroundImage: `url(${heroSkyline})`,
          backgroundSize: "auto 100%",
          backgroundPosition: "center bottom",
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-[38%] top-0 bg-gradient-to-b from-[#e9f5f6] via-[#e9f5f6]/90 to-transparent" />

      <div className="relative z-10 flex min-h-0 flex-1 flex-col px-7 pt-14 xl:px-9 xl:pt-16">
        <h2 className="font-display text-[clamp(28px,3vw,42px)] font-extrabold leading-[1.05] tracking-tight text-foreground">
          Cash In <span className="text-red">3 Days.</span>
          <br />
          Sold As-Is.
        </h2>
        <div
          className={`mt-4 flex min-h-0 flex-1 flex-col overflow-visible transition-opacity duration-200 ease-out ${visible ? "opacity-100" : "opacity-0"}`}
        >
          <BulletCards bullets={bullets} />
        </div>
      </div>

      <div className="relative z-10 h-[28%] min-h-[150px] max-h-[240px] shrink-0 overflow-visible">
        <div className="absolute inset-x-0 bottom-0 flex h-full items-end justify-center">
          <div className="relative flex h-full w-auto flex-col items-center justify-end">
            <img
              src={bubbleSold}
              alt="Zombie House Buyers, Sold In 3 Days"
              data-seller-bubble
              className="relative z-10 mb-[-11%] w-[70%] max-w-[300px]"
            />
            <img src={tealHouse} alt="" className="relative h-[78%] w-auto max-w-[520px]" />
          </div>
        </div>
      </div>
    </aside>
  );
}
