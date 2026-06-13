import { create } from 'zustand'
import type {
  ApprovalStep,
  Contract,
  Discrepancy,
  DiscrepancyReason,
  DistributorHQ,
  GoodsReceipt,
  InventoryLevel,
  MessageType,
  NegotiationMessage,
  POBatch,
  POLine,
  POStatus,
  PurchaseOrder,
  Role,
  SKU,
  ScenarioId,
  Supplier,
  User,
} from './types'
import calmTuesday from './scenarios/calm-tuesday'
import exceptionFriday from './scenarios/exception-friday'
import endOfMonthSurge from './scenarios/end-of-month-surge'
import { getDemoNow } from './clock'

export interface MockDataSlice {
  hqs: DistributorHQ[]
  suppliers: Supplier[]
  skus: SKU[]
  users: User[]
  contracts: Contract[]
  inventory: InventoryLevel[]
  pos: PurchaseOrder[]
  poLines: POLine[]
  batches: POBatch[]
  messages: NegotiationMessage[]
  discrepancies: Discrepancy[]
  receipts: GoodsReceipt[]
}

export interface SubmitForApprovalInput {
  poIds: string[]
}

export interface ApprovePOInput {
  poId: string
  approverUserId: string
  comment?: string
}

export interface RejectPOInput {
  poId: string
  approverUserId: string
  reason: string
}

export interface SendPOInput {
  poId: string
}

export interface AmendLineInput {
  poId: string
  skuId: string
  orderedQty?: number
  confirmedQty?: number | null
  unitPrice?: number
}

export interface ReceiveLineInput {
  poId: string
  skuId: string
  receivedQty: number
  discrepancyReason?: DiscrepancyReason
  discrepancyNote?: string
}

export interface AddMessageInput {
  poId: string
  senderRole: 'procurement' | 'supplier'
  senderName: string
  type: MessageType
  content: string
}

export interface UpsertSkuInput {
  id?: string
  code: string
  name: string
  category: import('./types').SKUCategory
  procurement_category: import('./types').ProcurementCategory
  supplier_id: string
  default_burn_per_day: number
  reorder_threshold_days: number
  unit_price_idr: number
}

export interface MockState extends MockDataSlice {
  currentRole: Role
  currentScenario: ScenarioId

  setCurrentRole: (role: Role) => void
  setCurrentScenario: (id: ScenarioId) => void
  resetToScenario: (id: ScenarioId) => void

  // PO lifecycle
  submitForApproval: (input: SubmitForApprovalInput) => void
  approveStep: (input: ApprovePOInput) => void
  rejectStep: (input: RejectPOInput) => void
  requestInfo: (poId: string, fromUserId: string, message: string) => void
  sendPO: (input: SendPOInput) => void
  acknowledgePO: (poId: string) => void
  flagPOForReview: (poId: string, reason: string) => void
  cancelPO: (poId: string) => void

  // Line ops
  amendLine: (input: AmendLineInput) => void
  receiveLine: (input: ReceiveLineInput) => void
  generateRemainderPO: (poId: string) => string | null

  // Messaging
  addMessage: (input: AddMessageInput) => void

  // Catalog
  upsertSku: (input: UpsertSkuInput) => SKU
  deleteSku: (skuId: string) => void
}

const SCENARIOS: Record<ScenarioId, MockDataSlice> = {
  'calm-tuesday': calmTuesday,
  'exception-friday': exceptionFriday,
  'end-of-month-surge': endOfMonthSurge,
}

function cloneSlice(slice: MockDataSlice): MockDataSlice {
  return {
    hqs: slice.hqs.map((x) => ({ ...x })),
    suppliers: slice.suppliers.map((x) => ({ ...x, category: [...x.category] })),
    skus: slice.skus.map((x) => ({ ...x })),
    users: slice.users.map((x) => ({ ...x })),
    contracts: slice.contracts.map((x) => ({ ...x })),
    inventory: slice.inventory.map((x) => ({ ...x })),
    pos: slice.pos.map((x) => ({
      ...x,
      approval_chain: x.approval_chain.map((s) => ({ ...s })),
    })),
    poLines: slice.poLines.map((x) => ({ ...x })),
    batches: slice.batches.map((x) => ({ ...x, po_ids: [...x.po_ids] })),
    messages: slice.messages.map((x) => ({ ...x })),
    discrepancies: slice.discrepancies.map((x) => ({ ...x })),
    receipts: slice.receipts.map((x) => ({ ...x })),
  }
}

const DEFAULT_SCENARIO: ScenarioId = 'calm-tuesday'
const DEFAULT_ROLE: Role = 'procurement-manager'

function nowIso(): string {
  return getDemoNow().toISOString()
}

function nextMessageId(existing: ReadonlyArray<{ id: string }>): string {
  return `msg-live-${existing.length + 1}-${getDemoNow().getTime().toString(36)}`
}

function recomputeLineFulfillment(line: POLine): POLine['fulfillment_status'] {
  if (line.received_qty <= 0) {
    if (line.confirmed_qty != null && line.confirmed_qty < line.ordered_qty)
      return 'partial'
    if (line.confirmed_qty != null) return 'confirmed'
    return 'pending'
  }
  if (line.received_qty < line.ordered_qty) return 'partial'
  if (line.discrepancy_reason) return 'discrepancy'
  return 'received'
}

function recomputePOStatus(po: PurchaseOrder, lines: POLine[]): POStatus {
  const myLines = lines.filter((l) => l.po_id === po.id)
  if (myLines.length === 0) return po.status
  const total = myLines.length
  const received = myLines.filter(
    (l) => l.fulfillment_status === 'received',
  ).length
  const anyReceived = myLines.some((l) => l.received_qty > 0)
  if (received === total) return 'fulfilled'
  if (anyReceived) return 'partially_fulfilled'
  return po.status
}

export const useMockStore = create<MockState>((set, get) => ({
  ...cloneSlice(SCENARIOS[DEFAULT_SCENARIO]),
  currentRole: DEFAULT_ROLE,
  currentScenario: DEFAULT_SCENARIO,

  setCurrentRole: (role) => set({ currentRole: role }),
  setCurrentScenario: (id) => {
    get().resetToScenario(id)
  },
  resetToScenario: (id) => {
    set({
      ...cloneSlice(SCENARIOS[id]),
      currentScenario: id,
    })
  },

  submitForApproval: ({ poIds }) => {
    const ids = new Set(poIds)
    set((state) => ({
      pos: state.pos.map((po) =>
        ids.has(po.id) && po.status === 'draft'
          ? {
              ...po,
              status:
                po.approval_tier === 1
                  ? ('pending_approval' as POStatus)
                  : ('pending_approval' as POStatus),
              submitted_at: nowIso(),
            }
          : po,
      ),
    }))
  },

  approveStep: ({ poId, approverUserId, comment }) => {
    set((state) => {
      const pos = state.pos.map((po) => {
        if (po.id !== poId) return po
        const chain = [...po.approval_chain]
        const idx = chain.findIndex(
          (s) =>
            s.status === 'pending' &&
            (s.approver_user_id === approverUserId || s.approver_user_id == null),
        )
        if (idx === -1) return po
        chain[idx] = {
          ...chain[idx],
          status: 'approved',
          acted_at: nowIso(),
          comment,
        }
        if (idx + 1 < chain.length) {
          chain[idx + 1] = { ...chain[idx + 1], status: 'pending' }
        }
        const allApproved = chain.every((s) => s.status === 'approved')
        return {
          ...po,
          approval_chain: chain,
          status: allApproved ? ('sent' as POStatus) : po.status,
        }
      })
      return { pos }
    })
  },

  rejectStep: ({ poId, approverUserId, reason }) => {
    set((state) => ({
      pos: state.pos.map((po) => {
        if (po.id !== poId) return po
        const chain = po.approval_chain.map((s, i) => {
          if (
            s.status === 'pending' &&
            (s.approver_user_id === approverUserId || s.approver_user_id == null)
          ) {
            return {
              ...s,
              status: 'rejected' as ApprovalStep['status'],
              acted_at: nowIso(),
              comment: reason,
            }
          }
          if (s.status === 'awaiting' && i > 0) {
            return s
          }
          return s
        })
        return {
          ...po,
          approval_chain: chain,
          status: 'draft' as POStatus,
          flagged_reason: reason,
        }
      }),
    }))
  },

  requestInfo: (poId, fromUserId, message) => {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id: nextMessageId(state.messages),
          po_id: poId,
          sender_role: 'procurement',
          sender_name:
            state.users.find((u) => u.id === fromUserId)?.name ?? 'Approver',
          type: 'inquiry',
          content: message,
          timestamp: nowIso(),
        },
      ],
    }))
  },

  sendPO: ({ poId }) => {
    set((state) => ({
      pos: state.pos.map((po) =>
        po.id === poId && po.status === 'pending_approval'
          ? { ...po, status: 'sent' as POStatus }
          : po,
      ),
    }))
  },

  acknowledgePO: (poId) => {
    set((state) => ({
      pos: state.pos.map((po) =>
        po.id === poId && po.status === 'sent'
          ? {
              ...po,
              status: 'acknowledged' as POStatus,
              acknowledged_at: nowIso(),
            }
          : po,
      ),
    }))
  },

  flagPOForReview: (poId, reason) => {
    set((state) => ({
      pos: state.pos.map((po) =>
        po.id === poId ? { ...po, flagged_reason: reason } : po,
      ),
    }))
  },

  cancelPO: (poId) => {
    set((state) => ({
      pos: state.pos.map((po) =>
        po.id === poId ? { ...po, status: 'cancelled' as POStatus } : po,
      ),
    }))
  },

  amendLine: ({ poId, skuId, orderedQty, confirmedQty, unitPrice }) => {
    set((state) => {
      const poLines = state.poLines.map((line) => {
        if (line.po_id !== poId || line.sku_id !== skuId) return line
        const next: POLine = {
          ...line,
          ordered_qty: orderedQty ?? line.ordered_qty,
          confirmed_qty:
            confirmedQty === undefined ? line.confirmed_qty : confirmedQty,
          unit_price: unitPrice ?? line.unit_price,
        }
        next.fulfillment_status = recomputeLineFulfillment(next)
        return next
      })
      const pos = state.pos.map((po) => {
        if (po.id !== poId) return po
        const total = poLines
          .filter((l) => l.po_id === poId)
          .reduce((s, l) => s + l.ordered_qty * l.unit_price, 0)
        return {
          ...po,
          total_value_idr: total,
          amendment_count: po.amendment_count + 1,
        }
      })
      return { poLines, pos }
    })
  },

  receiveLine: ({ poId, skuId, receivedQty, discrepancyReason, discrepancyNote }) => {
    set((state) => {
      const poLines = state.poLines.map((line) => {
        if (line.po_id !== poId || line.sku_id !== skuId) return line
        const next: POLine = {
          ...line,
          received_qty: receivedQty,
          discrepancy_reason: discrepancyReason ?? line.discrepancy_reason,
          discrepancy_note: discrepancyNote ?? line.discrepancy_note,
        }
        next.fulfillment_status = recomputeLineFulfillment(next)
        return next
      })
      const pos = state.pos.map((po) =>
        po.id === poId ? { ...po, status: recomputePOStatus(po, poLines) } : po,
      )
      let discrepancies = state.discrepancies
      if (discrepancyReason) {
        discrepancies = [
          ...state.discrepancies,
          {
            id: `disc-live-${state.discrepancies.length + 1}`,
            po_id: poId,
            sku_id: skuId,
            reason_code: discrepancyReason,
            note: discrepancyNote ?? '',
            photo_url: '',
            created_by: 'user-budi',
            created_at: nowIso(),
          },
        ]
      }
      return { poLines, pos, discrepancies }
    })
  },

  generateRemainderPO: (poId) => {
    const state = get()
    const original = state.pos.find((p) => p.id === poId)
    if (!original) return null
    const shortLines = state.poLines.filter(
      (l) =>
        l.po_id === poId &&
        l.received_qty < l.ordered_qty &&
        l.fulfillment_status !== 'received',
    )
    if (shortLines.length === 0) return null
    const newId = `PO-2026-R${String(state.pos.length + 1).padStart(3, '0')}`
    const total = shortLines.reduce(
      (s, l) => s + (l.ordered_qty - l.received_qty) * l.unit_price,
      0,
    )
    const next: PurchaseOrder = {
      ...original,
      id: newId,
      status: 'draft',
      total_value_idr: total,
      created_at: nowIso(),
      submitted_at: undefined,
      acknowledged_at: undefined,
      shipped_at: undefined,
      closed_at: undefined,
      amendment_count: 0,
      note: `Remainder of ${original.id} for unfulfilled lines`,
    }
    const newLines: POLine[] = shortLines.map((l) => ({
      ...l,
      po_id: newId,
      ordered_qty: l.ordered_qty - l.received_qty,
      confirmed_qty: null,
      received_qty: 0,
      fulfillment_status: 'pending',
      discrepancy_reason: undefined,
      discrepancy_note: undefined,
    }))
    set({
      pos: [...state.pos, next],
      poLines: [...state.poLines, ...newLines],
    })
    return newId
  },

  addMessage: ({ poId, senderRole, senderName, type, content }) => {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          id: nextMessageId(state.messages),
          po_id: poId,
          sender_role: senderRole,
          sender_name: senderName,
          type,
          content,
          timestamp: nowIso(),
        },
      ],
    }))
  },

  upsertSku: (input) => {
    const state = get()
    if (input.id) {
      const existing = state.skus.find((s) => s.id === input.id)
      if (existing) {
        const updated: SKU = { ...existing, ...input, id: existing.id }
        set({ skus: state.skus.map((s) => (s.id === existing.id ? updated : s)) })
        return updated
      }
    }
    const id =
      input.id ?? `sku-${String(state.skus.length + 1).padStart(3, '0')}`
    const created: SKU = {
      id,
      code: input.code,
      name: input.name,
      category: input.category,
      procurement_category: input.procurement_category,
      supplier_id: input.supplier_id,
      default_burn_per_day: input.default_burn_per_day,
      reorder_threshold_days: input.reorder_threshold_days,
      unit_price_idr: input.unit_price_idr,
    }
    set({ skus: [...state.skus, created] })
    return created
  },

  deleteSku: (skuId) => {
    set((state) => ({ skus: state.skus.filter((s) => s.id !== skuId) }))
  },
}))

// Selectors
export function selectActiveHqId(state: MockState): string {
  return state.hqs[0]?.id ?? 'hq-jkt-01'
}

export function selectSupplierById(
  state: MockState,
  id: string,
): Supplier | undefined {
  return state.suppliers.find((s) => s.id === id)
}

export function selectPOById(
  state: MockState,
  id: string,
): PurchaseOrder | undefined {
  return state.pos.find((p) => p.id === id)
}

export function selectLinesForPO(state: MockState, poId: string): POLine[] {
  return state.poLines.filter((l) => l.po_id === poId)
}

export function selectMessagesForPO(
  state: MockState,
  poId: string,
): NegotiationMessage[] {
  return state.messages
    .filter((m) => m.po_id === poId)
    .sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp))
}

export function selectSkuById(state: MockState, id: string): SKU | undefined {
  return state.skus.find((s) => s.id === id)
}

export function selectContractsForSupplier(
  state: MockState,
  supplierId: string,
): Contract[] {
  return state.contracts.filter((c) => c.supplier_id === supplierId)
}

export function selectPendingApprovalsForUser(
  state: MockState,
  userId: string,
): PurchaseOrder[] {
  return state.pos.filter(
    (po) =>
      po.status === 'pending_approval' &&
      po.approval_chain.some(
        (s) => s.status === 'pending' && s.approver_user_id === userId,
      ),
  )
}

export function selectDiscrepanciesForPO(
  state: MockState,
  poId: string,
): Discrepancy[] {
  return state.discrepancies.filter((d) => d.po_id === poId)
}

export function selectAllOpenDiscrepancies(state: MockState): Discrepancy[] {
  return state.discrepancies
}

export function selectKpiForPeriod(
  _state: MockState,
  period: 'today' | '7d' | '30d',
): {
  fillRatePct: number
  onTimePct: number
  spendIdr: number
  avgLeadTimeDays: number
  partialPct: number
} {
  const factor = period === 'today' ? 1 : period === '7d' ? 1.1 : 1.25
  return {
    fillRatePct: Math.round(92.4 / factor * 10) / 10,
    onTimePct: Math.round(88.5 / factor * 10) / 10,
    spendIdr: Math.round(2_450_000_000 * factor),
    avgLeadTimeDays: Math.round(8.6 * factor * 10) / 10,
    partialPct: Math.round(11.2 * factor * 10) / 10,
  }
}
