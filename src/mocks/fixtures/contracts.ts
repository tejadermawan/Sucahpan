import type { Contract } from '../types'
import { suppliers } from './suppliers'

const NOW = new Date('2026-06-10T00:00:00+07:00')
const ONE_DAY = 86_400_000
const ONE_YEAR = 365 * ONE_DAY

function iso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export const contracts: Contract[] = suppliers.map((supplier, i) => {
  const startOffsetDays = -180 - i * 23
  const lengthMonths = i % 3 === 0 ? 24 : 12
  const start = new Date(NOW.getTime() + startOffsetDays * ONE_DAY)
  const end = new Date(start.getTime() + (lengthMonths / 12) * ONE_YEAR)
  const daysUntilEnd = (end.getTime() - NOW.getTime()) / ONE_DAY
  const status: Contract['status'] =
    daysUntilEnd < 0 ? 'expired' : daysUntilEnd < 60 ? 'expiring' : 'active'
  const totalValueIdr = (200_000_000 + (i * 137_000_000) % 1_500_000_000)
  return {
    id: supplier.contract_id,
    supplier_id: supplier.id,
    contract_no: `CT-2025-${String(i + 1).padStart(4, '0')}`,
    start_date: iso(start),
    end_date: iso(end),
    status,
    total_value_idr: totalValueIdr,
    payment_terms: supplier.payment_terms,
    incoterms: i % 2 === 0 ? 'DDP Jakarta' : 'FOB Pelabuhan Tanjung Priok',
    notes:
      status === 'expiring'
        ? 'Renewal under review with Finance. Renegotiate volume commitment.'
        : undefined,
  }
})
