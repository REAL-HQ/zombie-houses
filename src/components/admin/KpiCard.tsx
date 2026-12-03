import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({ label, value, subtitle, icon: Icon, tint = "bg-muted", iconColor = "text-foreground" }: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  tint?: string;
  iconColor?: string;
}) {
  return (
    <Card className="rounded-2xl border-black/5 p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tint)}>
          <Icon className={cn("h-5 w-5", iconColor)} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </div>
    </Card>
  );
}
