import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  MapPin,
  BedDouble,
  Bath,
  Phone,
  Mail,
  MessageSquare,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { ScoreBadge } from "./CrmWidgets";
import { computeLeadScore } from "@/lib/crm";
import { getPipelineStage, daysInStage, formatMoney } from "@/lib/pipeline-config";
import { leadFullName, type SellerLead } from "@/lib/seller-lead-admin";
import { displayPhone, phoneHref } from "@/lib/phone";
import { cn } from "@/lib/utils";
type SortKey =
  | "address"
  | "property_type"
  | "stage"
  | "bedrooms"
  | "square_feet"
  | "asking_price"
  | "arv"
  | "offer_amount"
  | "score"
  | "days"
  | "first_name";
const columns: [SortKey, string][] = [
  ["address", "Property"],
  ["property_type", "Type"],
  ["stage", "Stage"],
  ["bedrooms", "Beds / Baths"],
  ["square_feet", "Sq Ft"],
  ["asking_price", "Asking"],
  ["arv", "ARV"],
  ["offer_amount", "Offer"],
  ["score", "Score"],
  ["days", "Days"],
  ["first_name", "Contact"],
];
export function ContactActions({ lead, labels = false }: { lead: SellerLead; labels?: boolean }) {
  return (
    <TooltipProvider>
      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        {[
          {
            label: "Call",
            icon: Phone,
            href: lead.phone ? phoneHref(lead.phone) : null,
            tip: lead.phone ? displayPhone(lead.phone) : "No Phone",
          },
          {
            label: "Text",
            icon: MessageSquare,
            href: lead.phone && lead.sms_opt_in ? `sms:${lead.phone}` : null,
            tip: lead.sms_opt_in ? "Text Seller" : "No SMS Consent",
          },
          {
            label: "Email",
            icon: Mail,
            href: lead.email ? `mailto:${lead.email}` : null,
            tip: lead.email || "No Email",
          },
        ].map(({ label, icon: Icon, href, tip }) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <span>
                <Button
                  variant="outline"
                  size={labels ? "sm" : "icon"}
                  aria-label={label}
                  disabled={!href}
                  asChild={Boolean(href)}
                >
                  {href ? (
                    <a href={href}>
                      <Icon className="h-3.5 w-3.5" />
                      {labels && label}
                    </a>
                  ) : (
                    <span>
                      <Icon className="h-3.5 w-3.5" />
                      {labels && label}
                    </span>
                  )}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{tip}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
}
export function CrmLeadTable({
  leads,
  scoreSort = false,
}: {
  leads: SellerLead[];
  scoreSort?: boolean;
}) {
  const navigate = useNavigate();
  const [sort, setSort] = useState<SortKey>(scoreSort ? "score" : "address");
  const [asc, setAsc] = useState(!scoreSort);
  const [page, setPage] = useState(0);
  const value = (l: SellerLead, key: SortKey) =>
    key === "score"
      ? computeLeadScore(l).score
      : key === "days"
        ? daysInStage(l.stage_changed_at)
        : (l[key] ?? "");
  const sorted = [...leads].sort((a, b) => {
    const x = value(a, sort),
      y = value(b, sort);
    return (
      (typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y))) * (asc ? 1 : -1)
    );
  });
  const pages = Math.max(1, Math.ceil(sorted.length / 25));
  const current = Math.min(page, pages - 1);
  const visible = sorted.slice(current * 25, current * 25 + 25);
  function csv() {
    const keys = [
      "address",
      "first_name",
      "last_name",
      "email",
      "phone",
      "stage",
      "asking_price",
      "arv",
      "offer_amount",
    ] as const;
    const escape = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const data = [
      keys.join(","),
      ...sorted.map((l) => keys.map((k) => escape(l[k])).join(",")),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "zombie-houses-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <div className="flex items-center justify-between border-b px-5 py-3">
        <p className="text-xs text-muted-foreground">{leads.length} Leads</p>
        <Button variant="ghost" size="sm" onClick={csv}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1170px] text-left text-xs">
          <thead className="bg-muted/50">
            <tr>
              {columns.map(([key, label]) => (
                <th key={key} className="p-3 font-medium text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-auto p-0 text-xs"
                    onClick={() => {
                      setSort(key);
                      setAsc(sort === key ? !asc : true);
                      setPage(0);
                    }}
                  >
                    {label}
                    <ArrowUpDown className="h-3 w-3" />
                  </Button>
                </th>
              ))}
              <th className="p-3 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((l) => {
              const stage = getPipelineStage(l.stage);
              const days = daysInStage(l.stage_changed_at);
              return (
                <tr
                  key={l.id}
                  tabIndex={0}
                  className="cursor-pointer border-t hover:bg-muted/30"
                  onClick={() =>
                    void navigate({
                      to: "/admin/leads/$leadId",
                      params: { leadId: l.id },
                      search: { test: l.is_test ? 1 : 0 },
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      void navigate({
                        to: "/admin/leads/$leadId",
                        params: { leadId: l.id },
                        search: { test: l.is_test ? 1 : 0 },
                      });
                  }}
                >
                  <td className="max-w-64 p-3">
                    <div className="flex gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-red" />
                      <div>
                        <p className="font-semibold">{l.address_line1 || l.address}</p>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {[l.city, l.state, l.postcode].filter(Boolean).join(" ") || "—"}
                        </p>
                        <div className="mt-1 flex gap-1">
                          {l.is_test && (
                            <Badge variant="outline" className="text-[9px]">
                              TEST
                            </Badge>
                          )}
                          {l.status === "partial" && (
                            <Badge variant="outline" className="text-[9px]">
                              Partial
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <Badge variant="secondary" className="text-[10px]">
                      {l.property_type || "—"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <span
                      className={cn(
                        "whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-semibold",
                        stage.tint,
                        stage.color,
                      )}
                    >
                      {stage.label}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="h-3 w-3" />
                      {l.bedrooms ?? "—"}
                      <Bath className="ml-1 h-3 w-3" />
                      {l.bathrooms ?? "—"}
                    </span>
                  </td>
                  <td className="p-3">{l.square_feet?.toLocaleString() ?? "—"}</td>
                  <td className="p-3 font-semibold text-crm-positive">
                    {formatMoney(l.asking_price)}
                  </td>
                  <td className="p-3">{formatMoney(l.arv)}</td>
                  <td className="p-3">{formatMoney(l.offer_amount)}</td>
                  <td className="p-3">
                    <ScoreBadge lead={l} />
                  </td>
                  <td className="p-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-1",
                        stage.targetDays > 0 && days > stage.targetDays
                          ? "bg-red/10 text-red"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {days}d
                    </span>
                  </td>
                  <td className="p-3">
                    <p className="whitespace-nowrap font-medium">{leadFullName(l)}</p>
                    <p className="mt-1 text-[9px] text-muted-foreground">SELLER</p>
                  </td>
                  <td className="p-3">
                    <ContactActions lead={l} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!visible.length && (
          <div className="py-16 text-center">
            <h3 className="text-base">No Leads Found</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              New Seller Submissions Will Appear Here.
            </p>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
        <span>
          Page {current + 1} Of {pages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous Page"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next Page"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
