import { Badge } from "@/components/ui/badge";
import { getPipelineStage } from "@/lib/pipeline-config";
import type { SellerLead } from "@/lib/seller-lead-admin";
import { cn } from "@/lib/utils";

export function LeadStatusBadges({ lead, showStage = true, showTest = true }: { lead: SellerLead; showStage?: boolean; showTest?: boolean }) {
  const stage = getPipelineStage(lead.stage);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant="outline" className={cn("text-[10px]", lead.status === "complete" ? "border-emerald-200 text-emerald-700" : "border-amber-200 text-amber-700")}>
        {lead.status === "complete" ? "Complete" : `Partial · Step ${lead.last_step ?? 0}/12`}
      </Badge>
      {showStage && <Badge variant="outline" className={cn("text-[10px]", stage.tint, stage.color)}>{stage.label}</Badge>}
      {showTest && lead.is_test && <Badge variant="outline" className="text-[9px] text-muted-foreground">TEST</Badge>}
    </div>
  );
}
