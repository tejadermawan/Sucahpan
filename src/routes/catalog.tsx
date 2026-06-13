import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { SearchIcon } from "@hugeicons/core-free-icons"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useMockStore } from "@/mocks/state"
import type { ProcurementCategory } from "@/mocks/types"

import { formatCompactIDR, formatShortDate } from "@/components/dc/format"

export const Route = createFileRoute("/catalog")({ component: CatalogPage })

function CatalogPage() {
  const skus = useMockStore((s) => s.skus)
  const suppliers = useMockStore((s) => s.suppliers)
  const inventory = useMockStore((s) => s.inventory)

  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | ProcurementCategory
  >("all")
  const [supplierFilter, setSupplierFilter] = React.useState<string>("all")

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return skus.filter((sku) => {
      if (
        categoryFilter !== "all" &&
        sku.procurement_category !== categoryFilter
      )
        return false
      if (supplierFilter !== "all" && sku.supplier_id !== supplierFilter)
        return false
      if (
        q &&
        !sku.name.toLowerCase().includes(q) &&
        !sku.code.toLowerCase().includes(q)
      )
        return false
      return true
    })
  }, [skus, search, categoryFilter, supplierFilter])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Catalog
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Procurement catalog. Every SKU is sourced from a primary supplier with a
          published lead time and contract price. Expected stock-in dates reflect
          open POs that will replenish inventory.
        </p>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <HugeiconsIcon
            icon={SearchIcon}
            strokeWidth={2}
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or code"
            className="w-72 pl-9"
          />
        </div>
        <Select
          value={categoryFilter}
          onValueChange={(v) =>
            setCategoryFilter(v as "all" | ProcurementCategory)
          }
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            <SelectItem value="Personal Care">Personal Care</SelectItem>
            <SelectItem value="Food & Bev">Food & Bev</SelectItem>
            <SelectItem value="Home Care">Home Care</SelectItem>
            <SelectItem value="Beverages">Beverages</SelectItem>
          </SelectContent>
        </Select>
        <Select value={supplierFilter} onValueChange={setSupplierFilter}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="All suppliers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All suppliers</SelectItem>
            {suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Primary supplier</TableHead>
              <TableHead>Unit price</TableHead>
              <TableHead>On hand</TableHead>
              <TableHead>Expected stock-in</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((sku) => {
              const supplier = suppliers.find((s) => s.id === sku.supplier_id)
              const inv = inventory.find((r) => r.sku_id === sku.id)
              return (
                <TableRow key={sku.id}>
                  <TableCell>
                    <div className="font-medium">{sku.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {sku.code}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {sku.procurement_category}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">
                      {supplier?.name ?? sku.supplier_id}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {supplier?.lead_time_days ?? "?"} day lead time
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCompactIDR(sku.unit_price_idr)}
                  </TableCell>
                  <TableCell>
                    {inv ? (
                      <div className="flex flex-col">
                        <span className="tabular-nums">{inv.on_hand} units</span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {inv.days_of_cover.toFixed(1)} d cover
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Not tracked
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {inv?.pending_qty && inv.pending_qty > 0 ? (
                      <Badge
                        variant="ghost"
                        className="bg-sky-500/10 text-sky-700 dark:text-sky-300 font-normal"
                      >
                        {inv.pending_qty} pending
                        {inv.expected_stock_in_start && inv.expected_stock_in_end ? (
                          <>
                            {" "}
                            (ETA {formatShortDate(inv.expected_stock_in_start)}
                            {" – "}
                            {formatShortDate(inv.expected_stock_in_end)})
                          </>
                        ) : null}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        No incoming PO
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
          {filtered.length} SKUs, {skus.length} total
        </CardContent>
      </Card>
    </div>
  )
}
