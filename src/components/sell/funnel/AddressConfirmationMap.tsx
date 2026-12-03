import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export function AddressConfirmationMap({ lat, lng }: { lat: number; lng: number }) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    void import("leaflet").then((L) => {
      if (disposed || !elementRef.current) return;
      map = L.map(elementRef.current, { scrollWheelZoom: false }).setView([lat, lng], 17);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const pin = L.divIcon({ className: "seller-map-pin", html: '<div style="width:22px;height:22px;border-radius:9999px;background:var(--red);border:4px solid white;box-shadow:0 2px 8px #0006"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
      L.marker([lat, lng], { icon: pin }).addTo(map);
      window.setTimeout(() => map?.invalidateSize(), 50);
    });
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [lat, lng]);

  return <div ref={elementRef} className="h-64 w-full overflow-hidden rounded-xl border border-black/10 lg:h-[min(16rem,28svh)]" aria-label="Map showing the selected property location" />;
}
