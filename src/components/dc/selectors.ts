// Derived selectors composed from the procurement mock store contract.
import type { MockState } from "@/mocks/state"
import type {
  POLine,
  POStatus,
  PurchaseOrder,
  Supplier,
} from "@/mocks/types"

export function getActiveHqId(state: MockState): string {
  return state.hqs[0]?.id ?? "hq-jkt-01"
}

export function posForHq(state: MockState, hqId: string): PurchaseOrder[] {
  return state.pos.filter((p) => p.hq_id === hqId)
}

export function lineTotal(line: POLine): number {
  return line.ordered_qty * line.unit_price
}

export function poSubtotal(lines: POLine[]): number {
  return lines.reduce((s, l) => s + lineTotal(l), 0)
}

export function supplierName(suppliers: Supplier[], id: string): string {
  return suppliers.find((s) => s.id === id)?.name ?? id
}

export function isLifecycleOpen(status: POStatus): boolean {
  return (
    status !== "draft" &&
    status !== "fulfilled" &&
    status !== "cancelled"
  )
}

export function lifecycleStage(status: POStatus): {
  index: number
  label: string
} {
  switch (status) {
    case "sent":
      return { index: 0, label: "Sent" }
    case "acknowledged":
      return { index: 1, label: "Acknowledged" }
    case "in_production":
      return { index: 2, label: "In Production" }
    case "shipped":
      return { index: 3, label: "Shipped" }
    case "partially_fulfilled":
      return { index: 4, label: "Partially Received" }
    case "fulfilled":
      return { index: 5, label: "Closed" }
    default:
      return { index: -1, label: status }
  }
}

export function progressForPO(
  po: PurchaseOrder,
  lines: POLine[],
): { received: number; ordered: number; pct: number } {
  const myLines = lines.filter((l) => l.po_id === po.id)
  const ordered = myLines.reduce((s, l) => s + l.ordered_qty, 0)
  const received = myLines.reduce((s, l) => s + l.received_qty, 0)
  return {
    ordered,
    received,
    pct: ordered === 0 ? 0 : Math.round((received / ordered) * 100),
  }
}
