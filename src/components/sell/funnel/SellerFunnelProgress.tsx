import { cn } from "@/lib/utils";

const labels = ["Your Info", "Property", "Details", "Offer"] as const;

export function SellerFunnelProgress({
  step,
  compact = false,
  className,
}: {
  step: string;
  compact?: boolean;
  className?: string;
}) {
  const numericStep = Number(step);
  const active = step === "done" ? 3 : numericStep === 1 ? 0 : numericStep >= 2 && numericStep <= 7 ? 1 : numericStep >= 8 && numericStep <= 12 ? 2 : 1;
  return (
    <div className={cn(compact ? "mb-4 lg:mb-0" : "mb-6 lg:mb-8", className)} aria-label={`Progress: ${labels[active]}`} data-seller-progress>
      <div className="grid grid-cols-4 gap-2">
        {labels.map((label, index) => (
          <div key={label}>
            <div className={cn("h-1.5 rounded-full", index <= active ? "bg-red" : "bg-black/10")} />
            <p className={cn("mt-1.5 text-center text-[10px] sm:text-xs", index === active ? "font-bold text-foreground" : "font-medium text-muted-foreground")}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
