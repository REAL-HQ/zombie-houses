import { SELLER_TIMELINE_LABELS } from "@/lib/seller-funnel";
import {
  BadgeDollarSign,
  CalendarClock,
  Clock,
  FileText,
  Handshake,
  MessageCircle,
  Phone,
  Users,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export type PipelineStageId =
  | "new"
  | "contacted"
  | "appointment"
  | "offer_made"
  | "follow_up"
  | "negotiating"
  | "under_contract"
  | "closed"
  | "dead";

export type PipelineCategory = "discovery" | "intent" | "commitment" | "outcome" | "dead";

export type PipelineStage = {
  id: PipelineStageId;
  label: string;
  icon: LucideIcon;
  targetDays: number;
  category: PipelineCategory;
  color: string;
  tint: string;
  iconColor: string;
  accent: string;
};

export const PIPELINE_STAGES: PipelineStage[] = [
  { id: "new", label: "New Lead", icon: Users, targetDays: 2, category: "discovery", color: "text-red", tint: "bg-red/10", iconColor: "text-red", accent: "bg-red" },
  { id: "contacted", label: "Contacted", icon: Phone, targetDays: 5, category: "discovery", color: "text-red", tint: "bg-red/10", iconColor: "text-red", accent: "bg-red" },
  { id: "appointment", label: "Appointment", icon: CalendarClock, targetDays: 3, category: "discovery", color: "text-red", tint: "bg-red/10", iconColor: "text-red", accent: "bg-red" },
  { id: "offer_made", label: "Offer Made", icon: FileText, targetDays: 7, category: "intent", color: "text-amber-700", tint: "bg-amber-100", iconColor: "text-amber-600", accent: "bg-amber-500" },
  { id: "follow_up", label: "Follow Up", icon: Clock, targetDays: 7, category: "intent", color: "text-amber-700", tint: "bg-amber-100", iconColor: "text-amber-600", accent: "bg-amber-500" },
  { id: "negotiating", label: "Negotiating", icon: MessageCircle, targetDays: 14, category: "intent", color: "text-amber-700", tint: "bg-amber-100", iconColor: "text-amber-600", accent: "bg-amber-500" },
  { id: "under_contract", label: "Under Contract", icon: Handshake, targetDays: 30, category: "commitment", color: "text-blue-700", tint: "bg-blue-100", iconColor: "text-blue-600", accent: "bg-blue-500" },
  { id: "closed", label: "Purchased", icon: BadgeDollarSign, targetDays: 0, category: "outcome", color: "text-emerald-700", tint: "bg-emerald-100", iconColor: "text-emerald-600", accent: "bg-emerald-500" },
  { id: "dead", label: "Dead", icon: XCircle, targetDays: 0, category: "dead", color: "text-muted-foreground", tint: "bg-muted", iconColor: "text-muted-foreground", accent: "bg-muted-foreground" },
];

export const DEFAULT_PIPELINE_STAGE: PipelineStageId = "new";

export function isPipelineStage(value: string): value is PipelineStageId {
  return PIPELINE_STAGES.some((stage) => stage.id === value);
}

export function getPipelineStage(value: string): PipelineStage {
  return PIPELINE_STAGES.find((stage) => stage.id === value) ?? { id: "new", label: "New Lead", icon: Users, targetDays: 2, category: "discovery", color: "text-red", tint: "bg-red/10", iconColor: "text-red", accent: "bg-red" };
}

export const TIMELINE_LABELS = SELLER_TIMELINE_LABELS;

export function formatMoney(value: number | null | undefined): string {
  return value == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export function formatCompactMoney(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function daysInStage(stageChangedAt: string): number {
  return Math.max(0, Math.floor((Date.now() - Date.parse(stageChangedAt)) / 86_400_000));
}
