import heroSkyline from "@/assets/hero-skyline.svg";
import greyHouse from "@/assets/hero-grey-house.svg";
import tealHouse from "@/assets/hero-teal-house.svg";
import whiteHouse from "@/assets/hero-white-house.svg";
import bubbleSold from "@/assets/hero-bubble-sold.png";
import bubbleFsbo from "@/assets/hero-bubble-fsbo.png";

function Houses() {
  return (
    <div className="flex h-full w-full items-end justify-center">
      <img src={greyHouse} alt="" className="hidden w-[21%] lg:block" />
      <div className="relative flex w-[32%] flex-col items-center justify-end">
        <img src={bubbleSold} alt="Sold In 3 Days" className="z-10 mb-[-12%] w-[78%]" />
        <img src={tealHouse} alt="" className="w-full" />
      </div>
      <div className="relative ml-[-3%] flex w-[31%] flex-col items-center justify-end">
        <img src={bubbleFsbo} alt="For Sale By Owner" className="z-10 mb-[-9%] w-[76%]" />
        <img src={whiteHouse} alt="" className="w-full" />
      </div>
      <img src={greyHouse} alt="" className="hidden w-[21%] lg:block" />
    </div>
  );
}

export function SellerFunnelIllustration() {
  return (
    <>
      <aside
        aria-label="Zombie Houses cash offer illustrations"
        className="relative hidden overflow-hidden bg-[#e9f5f6] lg:block"
      >
        {/* Skyline is a short wide SVG; size by height so it fills the panel upward. */}
        <div
          className="absolute inset-0 bg-bottom bg-no-repeat"
          style={{
            backgroundImage: `url(${heroSkyline})`,
            backgroundSize: "auto 100%",
            backgroundPosition: "center bottom",
          }}
        />
        {/* Houses are a short, wide scene; scale past the panel width (overflow hidden, bottom-centered) so they fill the lower half while keeping both speech bubbles on screen. */}
        <div className="absolute bottom-0 left-1/2 z-10 w-[190%] -translate-x-1/2">
          <Houses />
        </div>
      </aside>
      <div aria-hidden="true" className="relative h-[120px] overflow-hidden bg-[#e9f5f6] lg:hidden">
        <div
          className="absolute inset-x-0 bottom-0 h-full bg-bottom bg-no-repeat"
          style={{ backgroundImage: `url(${heroSkyline})`, backgroundSize: "auto 100%", backgroundPosition: "center bottom" }}
        />
        <div className="absolute inset-x-0 bottom-0 mx-auto h-[150px] w-[140%] max-w-none">
          <Houses />
        </div>
      </div>
    </>
  );
}
