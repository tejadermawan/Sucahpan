import type {
  ApprovalStep,
  Discrepancy,
  DiscrepancyReason,
  GoodsReceipt,
  InventoryLevel,
  NegotiationMessage,
  POBatch,
  POLine,
  POStatus,
  PurchaseOrder,
  SKU,
  Supplier,
} from '../types'
import { skus } from '../fixtures/skus'
import { suppliers } from '../fixtures/suppliers'
import { buildApprovalChain, computeSuggestedPOs } from '../engine'
import { isoOffset } from '../clock'

const HQ_ID = 'hq-jkt-01'

function seededRandom(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

export function buildInventory(
  selectedSkus: SKU[],
  dueRatio: number,
  seed: number,
): InventoryLevel[] {
  const rng = seededRandom(seed)
  const rows: InventoryLevel[] = []
  for (const sku of selectedSkus) {
    const isDue = rng() < dueRatio
    const daysOfCover = isDue
      ? Math.round((rng() * (sku.reorder_threshold_days - 0.5) + 0.5) * 10) / 10
      : Math.round((sku.reorder_threshold_days + 4 + rng() * 18) * 10) / 10
    const onHand = Math.max(0, Math.round(daysOfCover * sku.default_burn_per_day))
    const hasPending = isDue && rng() < 0.4
    rows.push({
      hq_id: HQ_ID,
      sku_id: sku.id,
      on_hand: onHand,
      days_of_cover: daysOfCover,
      last_recompute_at: isoOffset(-90),
      pending_qty: hasPending ? Math.round(sku.default_burn_per_day * 7) : 0,
      expected_stock_in_start: hasPending ? isoOffset(60 * 24 * 5) : undefined,
      expected_stock_in_end: hasPending ? isoOffset(60 * 24 * 12) : undefined,
    })
  }
  return rows
}

interface PromoteOptions {
  promotePending: number
  promoteSent: number
  promoteAcknowledged: number
  promoteShipped: number
  promotePartial: number
  exceptions: Array<{ reason: DiscrepancyReason; note: string }>
  manualBoost: number
  seed: number
}

export interface BuiltScenario {
  inventory: InventoryLevel[]
  pos: PurchaseOrder[]
  poLines: POLine[]
  batches: POBatch[]
  messages: NegotiationMessage[]
  discrepancies: Discrepancy[]
  receipts: GoodsReceipt[]
}

function buildThread(
  poId: string,
  supplier: Supplier,
  scenario: 'standard' | 'partial' | 'pricing',
  rng: () => number,
): NegotiationMessage[] {
  const messages: NegotiationMessage[] = []
  const push = (
    sender: 'procurement' | 'supplier',
    type: NegotiationMessage['type'],
    content: string,
    minutesAgo: number,
  ) => {
    messages.push({
      id: `msg-${poId}-${messages.length + 1}`,
      po_id: poId,
      sender_role: sender,
      sender_name:
        sender === 'procurement' ? 'Budi Santoso' : supplier.contact_person,
      type,
      content,
      timestamp: isoOffset(-minutesAgo),
    })
  }
  push(
    'procurement',
    'inquiry',
    `Requesting delivery confirmation for ${poId}. Please confirm qty availability by next business day.`,
    180 + Math.floor(rng() * 60),
  )
  if (scenario === 'pricing') {
    push(
      'supplier',
      'price_negotiation',
      'Acknowledged. We need to revise unit price on 2 lines due to raw material cost. Proposed +4.5%.',
      150,
    )
    push(
      'procurement',
      'amendment_request',
      'Price adjustment noted. Please hold while Finance reviews. Will revert in 24h.',
      120,
    )
  } else if (scenario === 'partial') {
    push(
      'supplier',
      'delivery_confirmation',
      'Acknowledged. Can fulfill 80% of ordered qty. Remaining 20% available in 2 weeks.',
      90,
    )
    push(
      'procurement',
      'amendment_request',
      'Accepted partial. Please proceed with available stock. Raising amendment for remainder.',
      60,
    )
    push(
      'supplier',
      'acknowledgement',
      'Confirmed. Partial dispatch scheduled tomorrow morning.',
      30,
    )
  } else {
    push(
      'supplier',
      'delivery_confirmation',
      'Confirmed full qty. Dispatch on schedule.',
      45,
    )
    push(
      'procurement',
      'acknowledgement',
      'Thanks, will track receiving window.',
      30,
    )
  }
  return messages
}

export function buildScenario(opts: PromoteOptions): BuiltScenario {
  const inventory = buildInventory(skus, 0.42, opts.seed)
  const engine = computeSuggestedPOs({
    hqId: HQ_ID,
    suppliers,
    skus,
    inventory,
  })

  const pos: PurchaseOrder[] = [...engine.pos]
  const lines: POLine[] = [...engine.lines]
  const messages: NegotiationMessage[] = []
  const discrepancies: Discrepancy[] = []
  const rng = seededRandom(opts.seed + 7)

  const promotionPlan: Array<{ status: POStatus; count: number }> = [
    { status: 'pending_approval', count: opts.promotePending },
    { status: 'sent', count: opts.promoteSent },
    { status: 'acknowledged', count: opts.promoteAcknowledged },
    { status: 'shipped', count: opts.promoteShipped },
    { status: 'partially_fulfilled', count: opts.promotePartial },
  ]

  let idx = 0
  for (const step of promotionPlan) {
    for (let i = 0; i < step.count && idx < pos.length; i++, idx++) {
      const po = pos[idx]
      po.status = step.status

      if (step.status === 'pending_approval') {
        po.submitted_at = isoOffset(-120 - i * 30)
      }
      if (step.status === 'sent') {
        po.submitted_at = isoOffset(-240)
        po.approval_chain = po.approval_chain.map((s) => ({
          ...s,
          status: 'approved' as ApprovalStep['status'],
          acted_at: isoOffset(-180),
        }))
        const supplier = suppliers.find((s) => s.id === po.supplier_id)!
        messages.push(
          ...buildThread(po.id, supplier, 'standard', rng).slice(0, 1),
        )
      }
      if (step.status === 'acknowledged') {
        po.submitted_at = isoOffset(-360)
        po.acknowledged_at = isoOffset(-180)
        po.approval_chain = po.approval_chain.map((s) => ({
          ...s,
          status: 'approved' as ApprovalStep['status'],
          acted_at: isoOffset(-300),
        }))
        const supplier = suppliers.find((s) => s.id === po.supplier_id)!
        messages.push(...buildThread(po.id, supplier, 'standard', rng))
        // Confirm all lines
        for (const line of lines) {
          if (line.po_id === po.id) {
            line.confirmed_qty = line.ordered_qty
            line.fulfillment_status = 'confirmed'
          }
        }
      }
      if (step.status === 'shipped') {
        po.submitted_at = isoOffset(-720)
        po.acknowledged_at = isoOffset(-600)
        po.shipped_at = isoOffset(-60)
        po.approval_chain = po.approval_chain.map((s) => ({
          ...s,
          status: 'approved' as ApprovalStep['status'],
          acted_at: isoOffset(-660),
        }))
        const supplier = suppliers.find((s) => s.id === po.supplier_id)!
        messages.push(...buildThread(po.id, supplier, 'standard', rng))
        for (const line of lines) {
          if (line.po_id === po.id) {
            line.confirmed_qty = line.ordered_qty
            line.fulfillment_status = 'confirmed'
          }
        }
      }
      if (step.status === 'partially_fulfilled') {
        po.submitted_at = isoOffset(-1440)
        po.acknowledged_at = isoOffset(-1200)
        po.shipped_at = isoOffset(-240)
        po.amendment_count = 1
        po.approval_chain = po.approval_chain.map((s) => ({
          ...s,
          status: 'approved' as ApprovalStep['status'],
          acted_at: isoOffset(-1300),
        }))
        const supplier = suppliers.find((s) => s.id === po.supplier_id)!
        messages.push(...buildThread(po.id, supplier, 'partial', rng))
        let lineIdx = 0
        for (const line of lines) {
          if (line.po_id === po.id) {
            const ratio = lineIdx === 0 ? 0.6 : lineIdx === 1 ? 0.85 : 1
            line.confirmed_qty = Math.round(line.ordered_qty * 0.9)
            line.received_qty = Math.round(line.ordered_qty * ratio)
            line.fulfillment_status =
              ratio === 1 ? 'received' : ratio < 0.9 ? 'partial' : 'received'
            if (ratio < 0.9) {
              line.discrepancy_reason = 'short_shipped'
              line.discrepancy_note = `${line.ordered_qty - line.received_qty} units short shipped`
            }
            lineIdx += 1
          }
        }
      }
    }
  }

  // Build approval-pending POs with a partial approval chain
  for (let i = 0; i < pos.length; i++) {
    const po = pos[i]
    if (po.status === 'pending_approval' && po.approval_tier >= 2) {
      po.approval_chain = po.approval_chain.map((s, j) => {
        if (j === 0) {
          return {
            ...s,
            status: i % 3 === 0 ? 'approved' : 'pending',
            acted_at: i % 3 === 0 ? isoOffset(-60) : null,
          }
        }
        return s
      })
    }
  }

  // Manual procurement-initiated POs (drafts) to demonstrate diversity
  let manualCounter = pos.length + 1
  for (let i = 0; i < opts.manualBoost; i++) {
    const supplier = suppliers[(i + 3) % suppliers.length]
    const sku = skus.find((s) => s.supplier_id === supplier.id) ?? skus[0]
    const id = `PO-2026-${String(manualCounter).padStart(4, '0')}`
    manualCounter += 1
    const orderedQty = sku.default_burn_per_day * 10
    const total = orderedQty * sku.unit_price_idr
    const tier = total < 10_000_000 ? 1 : total < 50_000_000 ? 2 : total < 200_000_000 ? 3 : 4
    pos.push({
      id,
      supplier_id: supplier.id,
      hq_id: HQ_ID,
      status: 'draft',
      approval_tier: tier as 1 | 2 | 3 | 4,
      approval_chain: buildApprovalChain(tier as 1 | 2 | 3 | 4, 'user-budi'),
      total_value_idr: total,
      delivery_window_start: isoOffset(60 * 24 * supplier.lead_time_days),
      delivery_window_end: isoOffset(
        60 * 24 * (supplier.lead_time_days + 7),
      ),
      incoterms: 'DDP Distributor HQ Jakarta',
      category: sku.procurement_category,
      lead_time_days: supplier.lead_time_days,
      created_by: 'user-budi',
      created_at: isoOffset(-15 - i * 10),
      note: 'Manual order for end of month surge',
      amendment_count: 0,
    })
    lines.push({
      po_id: id,
      sku_id: sku.id,
      ordered_qty: orderedQty,
      confirmed_qty: null,
      received_qty: 0,
      unit_price: sku.unit_price_idr,
      fulfillment_status: 'pending',
    })
  }

  // Discrepancies on partially fulfilled POs
  for (let i = 0; i < opts.exceptions.length; i++) {
    const candidate = pos.find(
      (p) =>
        p.status === 'partially_fulfilled' &&
        !discrepancies.some((d) => d.po_id === p.id),
    )
    if (!candidate) break
    const e = opts.exceptions[i]
    discrepancies.push({
      id: `disc-${String(i + 1).padStart(2, '0')}`,
      po_id: candidate.id,
      reason_code: e.reason,
      note: e.note,
      photo_url: `/mock/discrepancies/${i + 1}.jpg`,
      created_by: 'user-budi',
      created_at: isoOffset(-30 - i * 20),
    })
    candidate.flagged_reason = e.note
  }

  // Batches: group recently sent POs into a submission batch
  const recentSent = pos.filter(
    (p) =>
      p.status === 'sent' ||
      p.status === 'acknowledged' ||
      p.status === 'shipped',
  )
  const batches: POBatch[] = []
  if (recentSent.length > 0) {
    const batchId = 'batch-2026-001'
    batches.push({
      id: batchId,
      hq_id: HQ_ID,
      submission_date: isoOffset(-1440),
      status: 'in_progress',
      po_ids: recentSent.map((p) => p.id),
      note: 'Daily submission run',
    })
    for (const p of recentSent) p.batch_id = batchId
  }

  return {
    inventory,
    pos,
    poLines: lines,
    batches,
    messages,
    discrepancies,
    receipts: [],
  }
}
