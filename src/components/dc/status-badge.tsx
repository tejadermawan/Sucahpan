import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type {
  ApprovalStepStatus,
  DiscrepancyReason,
  LineFulfillmentStatus,
  MessageType,
  POStatus,
} from "@/mocks/types"

const poTone: Record<POStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted text-muted-foreground" },
  pending_approval: {
    label: "Pending Approval",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  sent: {
    label: "Sent to Supplier",
    className: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  acknowledged: {
    label: "Acknowledged",
    className: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  },
  in_production: {
    label: "In Production",
    className: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  },
  shipped: {
    label: "Shipped",
    className: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  partially_fulfilled: {
    label: "Partially Fulfilled",
    className: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  },
  fulfilled: {
    label: "Fulfilled",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground line-through",
  },
}

export function POStatusBadge({
  status,
  className,
}: {
  status: POStatus
  className?: string
}) {
  const tone = poTone[status]
  return (
    <Badge variant="ghost" className={cn(tone.className, className)}>
      {tone.label}
    </Badge>
  )
}

const lineTone: Record<
  LineFulfillmentStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground" },
  confirmed: {
    label: "Confirmed",
    className: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  partial: {
    label: "Partial",
    className: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  },
  received: {
    label: "Received",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  discrepancy: {
    label: "Discrepancy",
    className: "bg-destructive/10 text-destructive",
  },
}

export function LineStatusBadge({
  status,
  className,
}: {
  status: LineFulfillmentStatus
  className?: string
}) {
  const tone = lineTone[status]
  return (
    <Badge variant="ghost" className={cn(tone.className, className)}>
      {tone.label}
    </Badge>
  )
}

const approvalTone: Record<
  ApprovalStepStatus,
  { label: string; className: string }
> = {
  approved: {
    label: "Approved",
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  pending: {
    label: "Pending",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  rejected: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive",
  },
  awaiting: {
    label: "Awaiting",
    className: "bg-muted text-muted-foreground",
  },
}

export function ApprovalStepBadge({
  status,
  className,
}: {
  status: ApprovalStepStatus
  className?: string
}) {
  const tone = approvalTone[status]
  return (
    <Badge variant="ghost" className={cn(tone.className, className)}>
      {tone.label}
    </Badge>
  )
}

export function discrepancyReasonLabel(code: DiscrepancyReason | string): string {
  switch (code) {
    case "short_shipped":
      return "Short shipped"
    case "damaged":
      return "Damaged"
    case "substituted":
      return "Substituted SKU"
    case "late":
      return "Late delivery"
    case "wrong_sku":
      return "Wrong SKU"
    case "other":
      return "Other"
    default:
      return String(code)
  }
}

export function messageTypeLabel(type: MessageType | string): string {
  switch (type) {
    case "inquiry":
      return "Inquiry"
    case "price_negotiation":
      return "Price Negotiation"
    case "delivery_confirmation":
      return "Delivery Confirmation"
    case "amendment_request":
      return "Amendment Request"
    case "acknowledgement":
      return "Acknowledgement"
    default:
      return String(type)
  }
}

const messageTone: Record<MessageType, string> = {
  inquiry: "bg-muted text-muted-foreground",
  price_negotiation: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  delivery_confirmation: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  amendment_request: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  acknowledgement: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
}

export function MessageTypeBadge({
  type,
  className,
}: {
  type: MessageType
  className?: string
}) {
  return (
    <Badge
      variant="ghost"
      className={cn(messageTone[type] ?? "bg-muted", className)}
    >
      {messageTypeLabel(type)}
    </Badge>
  )
}

const tierTone: Record<number, string> = {
  1: "bg-muted text-muted-foreground",
  2: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  3: "bg-amber-500/15 text-amber-800 dark:text-amber-200",
  4: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
}

export function TierBadge({ tier, className }: { tier: number; className?: string }) {
  return (
    <Badge variant="ghost" className={cn(tierTone[tier] ?? "bg-muted", className)}>
      Tier {tier}
    </Badge>
  )
}
