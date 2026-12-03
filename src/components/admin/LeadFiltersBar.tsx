import { Search, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { SELLER_TIMELINE_OPTIONS } from "@/lib/seller-funnel";
import { PIPELINE_STAGES } from "@/lib/pipeline-config";
import { DEFAULT_LEAD_FILTERS, type LeadFilters } from "@/lib/seller-lead-admin";

export function LeadFiltersBar({ filters, onChange }: { filters: LeadFilters; onChange: (filters: LeadFilters) => void }) {
  function update<K extends keyof LeadFilters>(key: K, value: LeadFilters[K]) { onChange({ ...filters, [key]: value }); }
  return (
    <Card className="mb-5 rounded-2xl border-black/5 p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1.8fr)_repeat(5,minmax(120px,1fr))]">
        <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search by address, name, phone, or email..." value={filters.search} onChange={(event) => update("search", event.target.value)} /></div>
        <FilterSelect label="Status" value={filters.status} onChange={(value) => update("status", value as LeadFilters["status"])} options={[["all", "All Status"], ["complete", "Complete"], ["partial", "Partial"]]} />
        <FilterSelect label="Stage" value={filters.stage} onChange={(value) => update("stage", value as LeadFilters["stage"])} options={[["all", "All Stages"], ...PIPELINE_STAGES.map((stage) => [stage.id, stage.label] as [string, string])]} />
        <FilterSelect label="Timeline" value={filters.timeline} onChange={(value) => update("timeline", value as LeadFilters["timeline"])} options={[["all", "All Timelines"], ...SELLER_TIMELINE_OPTIONS.map((option) => [option.value, option.label ?? option.value] as [string, string])]} />
        <FilterSelect label="SMS" value={filters.sms} onChange={(value) => update("sms", value as LeadFilters["sms"])} options={[["all", "All SMS"], ["yes", "Opted in"], ["no", "Not opted in"]]} />
        <FilterSelect label="Date" value={filters.date} onChange={(value) => update("date", value as LeadFilters["date"])} options={[["all", "All time"], ["today", "Today"], ["7d", "7 days"], ["30d", "30 days"]]} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2"><Switch id="show-test-leads" checked={filters.showTest} onCheckedChange={(checked) => update("showTest", checked)} /><Label htmlFor="show-test-leads" className="text-xs text-muted-foreground">Show test leads</Label></div>
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...DEFAULT_LEAD_FILTERS })}><X /> Clear Filters</Button>
      </div>
    </Card>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="bg-card"><SelectValue /></SelectTrigger><SelectContent>{options.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>;
}
