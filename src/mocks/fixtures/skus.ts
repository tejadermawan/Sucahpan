import type { ProcurementCategory, SKU, SKUCategory } from '../types'

interface SkuSeed {
  brand: string
  product: string
  variant: string
  category: SKUCategory
  procurement: ProcurementCategory
  supplier: string // supplier id
  burn: number
  threshold: number
  price: number
}

// Suppliers are referenced by id (supplier-001 through supplier-012).
const seeds: SkuSeed[] = [
  // PT Unilever Indonesia (supplier-001) Personal Care / Home Care
  { brand: 'Berseh', product: 'Sabun Mandi Batang', variant: 'Klasik 80g', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-001', burn: 22, threshold: 4, price: 3500 },
  { brand: 'Berseh', product: 'Sabun Mandi Cair', variant: 'Refill 450ml', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-001', burn: 9, threshold: 5, price: 18500 },
  { brand: 'Lembutku', product: 'Sampo', variant: 'Hitam 170ml', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-001', burn: 10, threshold: 5, price: 17500 },
  { brand: 'Lembutku', product: 'Sampo', variant: 'Anti Ketombe 170ml', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-001', burn: 9, threshold: 5, price: 18500 },
  { brand: 'Rumahku', product: 'Pembersih Lantai', variant: 'Botol 800ml', category: 'toiletries', procurement: 'Home Care', supplier: 'supplier-001', burn: 8, threshold: 5, price: 16500 },
  { brand: 'Rumahku', product: 'Pelembut Pakaian', variant: 'Sachet 22ml', category: 'toiletries', procurement: 'Home Care', supplier: 'supplier-001', burn: 28, threshold: 3, price: 1500 },

  // PT Indofood CBP (supplier-002) Food & Bev
  { brand: 'Mie Pak Eko', product: 'Mie Goreng', variant: 'Pedas 85g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-002', burn: 40, threshold: 3, price: 3500 },
  { brand: 'Mie Pak Eko', product: 'Mie Goreng', variant: 'Original 85g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-002', burn: 38, threshold: 3, price: 3500 },
  { brand: 'Mie Pak Eko', product: 'Mie Kuah', variant: 'Ayam Bawang 70g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-002', burn: 34, threshold: 3, price: 3000 },
  { brand: 'Mie Pak Eko', product: 'Mie Kuah', variant: 'Soto 70g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-002', burn: 28, threshold: 3, price: 3000 },

  // PT Mayora Indah (supplier-003)
  { brand: 'Renyahku', product: 'Keripik Kentang', variant: 'Original 75g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-003', burn: 18, threshold: 3, price: 9500 },
  { brand: 'Renyahku', product: 'Keripik Kentang', variant: 'Balado 75g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-003', burn: 16, threshold: 3, price: 9500 },
  { brand: 'Garingo', product: 'Wafer Cokelat', variant: 'Stik 40g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-003', burn: 26, threshold: 2, price: 4000 },
  { brand: 'Garingo', product: 'Biskuit Roma', variant: 'Cokelat 120g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-003', burn: 20, threshold: 3, price: 8500 },

  // PT Wings Surya (supplier-004) Home / Personal Care
  { brand: 'Rumahku', product: 'Deterjen Bubuk', variant: 'Sachet 60g', category: 'toiletries', procurement: 'Home Care', supplier: 'supplier-004', burn: 32, threshold: 3, price: 2500 },
  { brand: 'Rumahku', product: 'Deterjen Bubuk', variant: 'Pak 800g', category: 'toiletries', procurement: 'Home Care', supplier: 'supplier-004', burn: 11, threshold: 5, price: 19500 },
  { brand: 'Rumahku', product: 'Deterjen Cair', variant: 'Refill 750ml', category: 'toiletries', procurement: 'Home Care', supplier: 'supplier-004', burn: 7, threshold: 6, price: 23500 },

  // PT Coca-Cola Europacific Partners (supplier-005) Beverages
  { brand: 'Segarmu', product: 'Minuman Soda', variant: 'Kaleng 330ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-005', burn: 24, threshold: 3, price: 7500 },
  { brand: 'Segarmu', product: 'Minuman Isotonik', variant: 'Botol 500ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-005', burn: 20, threshold: 2, price: 7000 },
  { brand: 'Segarmu', product: 'Air Mineral', variant: 'Botol 600ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-005', burn: 60, threshold: 2, price: 3500 },

  // PT Sinar Sosro (supplier-006) Beverages
  { brand: 'Sehatea', product: 'Teh Botol', variant: 'Tawar 350ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-006', burn: 32, threshold: 2, price: 4500 },
  { brand: 'Sehatea', product: 'Teh Botol', variant: 'Manis 350ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-006', burn: 36, threshold: 2, price: 4500 },
  { brand: 'Sehatea', product: 'Teh Hijau', variant: 'Botol 500ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-006', burn: 18, threshold: 3, price: 6500 },

  // PT Garudafood (supplier-007)
  { brand: 'Mantul', product: 'Kacang Atom', variant: 'Pedas 100g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-007', burn: 15, threshold: 4, price: 6500 },
  { brand: 'Mantul', product: 'Kacang Atom', variant: 'Original 100g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-007', burn: 13, threshold: 4, price: 6500 },
  { brand: 'Mantul', product: 'Kacang Bawang', variant: 'Toples 200g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-007', burn: 9, threshold: 5, price: 14500 },

  // CV Sumber Makmur (supplier-008) under_review, long lead time
  { brand: 'Cilukbao', product: 'Roti Sobek', variant: 'Cokelat 200g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-008', burn: 14, threshold: 2, price: 12500 },
  { brand: 'Cilukbao', product: 'Roti Sobek', variant: 'Susu 200g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-008', burn: 13, threshold: 2, price: 12500 },
  { brand: 'Cilukbao', product: 'Bolu Pandan', variant: 'Slice 60g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-008', burn: 16, threshold: 2, price: 3500 },

  // CV Berkah Rasa (supplier-009) under_review
  { brand: 'Snekita', product: 'Permen Mint', variant: 'Roll 28g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-009', burn: 30, threshold: 2, price: 3000 },
  { brand: 'Snekita', product: 'Cokelat Batang', variant: 'Susu 45g', category: 'snacks', procurement: 'Food & Bev', supplier: 'supplier-009', burn: 17, threshold: 3, price: 6000 },

  // PT Nutrifood (supplier-010)
  { brand: 'Buahria', product: 'Jus Jeruk', variant: 'Kotak 250ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-010', burn: 18, threshold: 3, price: 5500 },
  { brand: 'Buahria', product: 'Jus Mangga', variant: 'Kotak 250ml', category: 'beverages', procurement: 'Beverages', supplier: 'supplier-010', burn: 16, threshold: 3, price: 5500 },

  // PT Kalbe Nutritionals (supplier-011)
  { brand: 'Susukita', product: 'Susu UHT', variant: 'Cokelat 250ml', category: 'beverages', procurement: 'Food & Bev', supplier: 'supplier-011', burn: 26, threshold: 2, price: 6500 },
  { brand: 'Susukita', product: 'Susu UHT', variant: 'Full Cream 1L', category: 'beverages', procurement: 'Food & Bev', supplier: 'supplier-011', burn: 9, threshold: 3, price: 19500 },

  // PT Procter & Gamble (supplier-012)
  { brand: 'Putihgigi', product: 'Pasta Gigi', variant: 'Mint 190g', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-012', burn: 12, threshold: 5, price: 14500 },
  { brand: 'Putihgigi', product: 'Pasta Gigi', variant: 'Herbal 190g', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-012', burn: 9, threshold: 5, price: 15500 },
  { brand: 'Halusin', product: 'Popok Bayi', variant: 'M 20s', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-012', burn: 7, threshold: 5, price: 48500 },
  { brand: 'Halusin', product: 'Pembalut Wanita', variant: 'Reguler 10s', category: 'toiletries', procurement: 'Personal Care', supplier: 'supplier-012', burn: 18, threshold: 4, price: 13500 },
]

export const skus: SKU[] = seeds.map((s, i) => {
  const idx = String(i + 1).padStart(3, '0')
  const code = `${s.brand.slice(0, 3).toUpperCase()}-${idx}`
  return {
    id: `sku-${idx}`,
    code,
    name: `${s.brand} ${s.product} ${s.variant}`,
    category: s.category,
    procurement_category: s.procurement,
    supplier_id: s.supplier,
    default_burn_per_day: s.burn,
    reorder_threshold_days: s.threshold,
    unit_price_idr: s.price,
  }
})
