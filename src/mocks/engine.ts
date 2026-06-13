import type {
  ApprovalStep,
  ApprovalTier,
  InventoryLevel,
  POLine,
  PurchaseOrder,
  SKU,
  Supplier,
} from './types'
import { getDemoNowIso, isoOffset } from './clock'

export interface EngineInput {
  hqId: string
  suppliers: Supplier[]
  skus: SKU[]
  inventory: InventoryLevel[]
}

export interface EngineResult {
  pos: PurchaseOrder[]
  lines: POLine[]
}

const COVER_DAYS_TARGET = 21
const DAY_MS = 86_400_000

export function tierFor(totalValueIdr: number): ApprovalTier {
  if (totalValueIdr < 10_000_000) return 1
  if (totalValueIdr < 50_000_000) return 2
  if (totalValueIdr < 200_000_000) return 3
  return 4
}

export function buildApprovalChain(
  tier: ApprovalTier,
  requesterId: string,
): ApprovalStep[] {
  const chain: ApprovalStep[] = []
  if (tier >= 2) {
    chain.push({
      step: 1,
      approver_role: 'Procurement Manager',
      approver_user_id: 'user-budi',
      approver_name: 'Budi Santoso',
      status: 'pending',
      acted_at: null,
    })
  }
  if (tier >= 3) {
    chain.push({
      step: 2,
      approver_role: 'Finance Manager',
      approver_user_id: 'user-finance-arif',
      approver_name: 'Arif Nugroho',
      status: 'awaiting',
      acted_at: null,
    })
  }
  if (tier >= 4) {
    chain.push({
      step: 3,
      approver_role: 'VP Operations',
      approver_user_id: 'user-hadi',
      approver_name: 'Pak Hadi Wijaya',
      status: 'awaiting',
      acted_at: null,
    })
  }
  if (chain.length === 0) {
    chain.push({
      step: 1,
      approver_role: 'Procurement Staff',
      approver_user_id: requesterId,
      approver_name: 'Procurement Staff',
      status: 'approved',
      acted_at: getDemoNowIso(),
      comment: 'Self-approved (Tier 1)',
    })
  }
  return chain
}

export function computeSuggestedPOs(input: EngineInput): EngineResult {
  const skuById = new Map(input.skus.map((s) => [s.id, s]))
  const supplierById = new Map(input.suppliers.map((s) => [s.id, s]))
  const inventoryBySku = new Map(input.inventory.map((row) => [row.sku_id, row]))

  // Group due SKUs by supplier
  const dueBySupplier = new Map<string, Array<{ sku: SKU; qty: number }>>()
  for (const sku of input.skus) {
    const inv = inventoryBySku.get(sku.id)
    if (!inv) continue
    if (inv.days_of_cover >= sku.reorder_threshold_days) continue
    const orderQty = Math.max(
      1,
      Math.round(sku.default_burn_per_day * COVER_DAYS_TARGET) -
        Math.max(0, inv.on_hand),
    )
    if (orderQty <= 0) continue
    const bucket = dueBySupplier.get(sku.supplier_id) ?? []
    bucket.push({ sku, qty: orderQty })
    dueBySupplier.set(sku.supplier_id, bucket)
  }

  const pos: PurchaseOrder[] = []
  const lines: POLine[] = []
  let counter = 1

  for (const [supplierId, items] of dueBySupplier) {
    const supplier = supplierById.get(supplierId)
    if (!supplier) continue
    if (items.length === 0) continue

    const id = `PO-2026-${String(counter).padStart(4, '0')}`
    counter += 1

    const total = items.reduce((s, it) => s + it.qty * it.sku.unit_price_idr, 0)
    const tier = tierFor(total)
    const now = new Date(getDemoNowIso())
    const startWindow = new Date(now.getTime() + supplier.lead_time_days * DAY_MS)
    const endWindow = new Date(startWindow.getTime() + 7 * DAY_MS)

    pos.push({
      id,
      supplier_id: supplier.id,
      hq_id: input.hqId,
      status: 'draft',
      approval_tier: tier,
      approval_chain: buildApprovalChain(tier, 'user-budi'),
      total_value_idr: total,
      delivery_window_start: startWindow.toISOString(),
      delivery_window_end: endWindow.toISOString(),
      incoterms: 'DDP Distributor HQ Jakarta',
      category: items[0].sku.procurement_category,
      lead_time_days: supplier.lead_time_days,
      created_by: 'user-budi',
      created_at: isoOffset(-30),
      amendment_count: 0,
    })

    for (const it of items) {
      lines.push({
        po_id: id,
        sku_id: it.sku.id,
        ordered_qty: it.qty,
        confirmed_qty: null,
        received_qty: 0,
        unit_price: it.sku.unit_price_idr,
        fulfillment_status: 'pending',
      })
    }
  }

  return { pos, lines }
}
