import { cn } from "@/lib/utils";

const labels = ["Your Info", "Property", "Details", "Done"] as const;

export function SellerFunnelProgress({ step, compact = false }: { step: string; compact?: boolean }) {
  const numericStep = Number(step);
  const active = step === "done" ? 3 : numericStep === 1 ? 0 : numericStep >= 2 && numericStep <= 7 ? 1 : numericStep >= 8 && numericStep <= 12 ? 2 : 1;
  return (
    <div className={cn("mb-7", compact && "lg:mb-3")} aria-label={`Progress: ${labels[active]}`}>
      <div className="grid grid-cols-4 gap-2">
        {labels.map((label, index) => (
          <div key={label}>
            <div className={cn("h-1.5 rounded-full", index <= active ? "bg-red" : "bg-black/10")} />
            <p className={cn("mt-2 text-center text-[10px] sm:text-xs", compact && "lg:mt-1.5", index === active ? "font-bold text-foreground" : "font-medium text-muted-foreground")}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

