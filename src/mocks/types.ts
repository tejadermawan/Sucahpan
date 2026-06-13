export type Role =
  | 'procurement-manager'
  | 'finance-approver'
  | 'supplier-contact'
  | 'procurement-supervisor'
  | 'vp-operations'

export type ScenarioId = 'calm-tuesday' | 'exception-friday' | 'end-of-month-surge'

export type POStatus =
  | 'draft'
  | 'pending_approval'
  | 'sent'
  | 'acknowledged'
  | 'in_production'
  | 'shipped'
  | 'partially_fulfilled'
  | 'fulfilled'
  | 'cancelled'

export type LineFulfillmentStatus =
  | 'pending'
  | 'confirmed'
  | 'partial'
  | 'received'
  | 'discrepancy'

export type ApprovalStepStatus = 'approved' | 'pending' | 'rejected' | 'awaiting'

export type MessageType =
  | 'inquiry'
  | 'price_negotiation'
  | 'delivery_confirmation'
  | 'amendment_request'
  | 'acknowledgement'

export type ApprovalTier = 1 | 2 | 3 | 4

export type DiscrepancyReason =
  | 'short_shipped'
  | 'damaged'
  | 'substituted'
  | 'late'
  | 'wrong_sku'
  | 'other'

export type SKUCategory = 'snacks' | 'beverages' | 'toiletries'

export type ProcurementCategory =
  | 'Personal Care'
  | 'Food & Bev'
  | 'Home Care'
  | 'Beverages'

export interface DistributorHQ {
  id: string
  name: string
  address: string
  region: string
}

export interface Supplier {
  id: string
  code: string
  name: string
  category: ProcurementCategory[]
  contact_person: string
  email: string
  phone: string
  contract_id: string
  payment_terms: string
  lead_time_days: number
  on_time_rate: number
  partial_fulfillment_rate: number
  status: 'active' | 'under_review' | 'blacklisted'
}

export interface SKU {
  id: string
  code: string
  name: string
  category: SKUCategory
  procurement_category: ProcurementCategory
  supplier_id: string
  default_burn_per_day: number
  reorder_threshold_days: number
  unit_price_idr: number
}

export interface InventoryLevel {
  hq_id: string
  sku_id: string
  on_hand: number
  days_of_cover: number
  last_recompute_at: string
  expected_stock_in_start?: string
  expected_stock_in_end?: string
  pending_qty: number
}

export interface POLine {
  po_id: string
  sku_id: string
  ordered_qty: number
  confirmed_qty: number | null
  received_qty: number
  unit_price: number
  fulfillment_status: LineFulfillmentStatus
  discrepancy_reason?: DiscrepancyReason
  discrepancy_note?: string
}

export interface ApprovalStep {
  step: number
  approver_role: string
  approver_user_id: string | null
  approver_name: string | null
  status: ApprovalStepStatus
  acted_at: string | null
  comment?: string
}

export interface NegotiationMessage {
  id: string
  po_id: string
  sender_role: 'procurement' | 'supplier'
  sender_name: string
  type: MessageType
  content: string
  timestamp: string
}

export interface PurchaseOrder {
  id: string
  supplier_id: string
  hq_id: string
  status: POStatus
  approval_tier: ApprovalTier
  approval_chain: ApprovalStep[]
  total_value_idr: number
  delivery_window_start: string
  delivery_window_end: string
  incoterms: string
  category: ProcurementCategory
  lead_time_days: number
  created_by: string
  created_at: string
  submitted_at?: string
  acknowledged_at?: string
  shipped_at?: string
  closed_at?: string
  batch_id?: string
  note?: string
  flagged_reason?: string
  amendment_count: number
}

export interface POBatch {
  id: string
  hq_id: string
  submission_date: string
  status: 'building' | 'submitted' | 'in_progress' | 'completed'
  po_ids: string[]
  note?: string
}

export interface Contract {
  id: string
  supplier_id: string
  contract_no: string
  start_date: string
  end_date: string
  status: 'active' | 'expiring' | 'expired'
  total_value_idr: number
  payment_terms: string
  incoterms: string
  notes?: string
}

export interface User {
  id: string
  role: Role
  name: string
  phone: string
  email?: string
  hq_id?: string
  supplier_id?: string
}

export interface Discrepancy {
  id: string
  po_id: string
  sku_id?: string
  reason_code: DiscrepancyReason
  note: string
  photo_url: string
  created_by: string
  created_at: string
}

export interface GoodsReceipt {
  id: string
  po_id: string
  photo_url: string
  signature_url: string
  captured_by: string
  captured_at: string
}
