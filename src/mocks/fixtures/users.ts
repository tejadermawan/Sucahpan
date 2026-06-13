import type { User } from '../types'

export const users: User[] = [
  {
    id: 'user-budi',
    role: 'procurement-manager',
    name: 'Budi Santoso',
    phone: '+62 811 1000 0001',
    email: 'budi.santoso@kdmp.id',
    hq_id: 'hq-jkt-01',
  },
  {
    id: 'user-sari',
    role: 'procurement-supervisor',
    name: 'Sari Lestari',
    phone: '+62 811 1000 0002',
    email: 'sari.lestari@kdmp.id',
    hq_id: 'hq-jkt-01',
  },
  {
    id: 'user-hadi',
    role: 'vp-operations',
    name: 'Pak Hadi Wijaya',
    phone: '+62 811 1000 0003',
    email: 'hadi.wijaya@kdmp.id',
    hq_id: 'hq-jkt-01',
  },
  {
    id: 'user-finance-arif',
    role: 'finance-approver',
    name: 'Arif Nugroho',
    phone: '+62 813 2000 0001',
    email: 'arif.nugroho@kdmp.id',
    hq_id: 'hq-jkt-01',
  },
  {
    id: 'user-finance-maya',
    role: 'finance-approver',
    name: 'Maya Permatasari',
    phone: '+62 813 2000 0002',
    email: 'maya.permatasari@kdmp.id',
    hq_id: 'hq-jkt-01',
  },
  // Supplier contact users (one per supplier with a handful seeded).
  {
    id: 'user-supplier-001',
    role: 'supplier-contact',
    name: 'Lia Andini',
    phone: '+62 21 5299 1111',
    email: 'lia.andini@unilever.id',
    supplier_id: 'supplier-001',
  },
  {
    id: 'user-supplier-002',
    role: 'supplier-contact',
    name: 'Rudi Hartanto',
    phone: '+62 21 5795 8822',
    email: 'rudi.hartanto@indofood.id',
    supplier_id: 'supplier-002',
  },
  {
    id: 'user-supplier-008',
    role: 'supplier-contact',
    name: 'Pak Eko Suryanto',
    phone: '+62 821 4567 8901',
    email: 'eko@sumber-makmur.co.id',
    supplier_id: 'supplier-008',
  },
]
