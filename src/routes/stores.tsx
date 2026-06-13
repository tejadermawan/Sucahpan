import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  SearchIcon,
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  Alert02Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { useMockStore } from "@/mocks/state"
import type { ProcurementCategory, Supplier } from "@/mocks/types"

import { formatCompactIDR } from "@/components/dc/format"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/stores")({ component: SuppliersPage })

function SuppliersPage() {
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const contracts = useMockStore((s) => s.contracts)

  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | ProcurementCategory
  >("all")
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | Supplier["status"]
  >("all")

  const stats = React.useMemo(() => {
    const map = new Map<
      string,
      { openPOs: number; openValue: number }
    >()
    for (const po of pos) {
      if (po.status === "draft" || po.status === "cancelled") continue
      if (po.status === "fulfilled") continue
      const cur = map.get(po.supplier_id) ?? { openPOs: 0, openValue: 0 }
      cur.openPOs += 1
      cur.openValue += po.total_value_idr
      map.set(po.supplier_id, cur)
    }
    return map
  }, [pos])

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return suppliers.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false
      if (
        categoryFilter !== "all" &&
        !s.category.includes(categoryFilter)
      )
        return false
      if (
        query &&
        !s.name.toLowerCase().includes(query) &&
        !s.code.toLowerCase().includes(query)
      )
        return false
      return true
    })
  }, [suppliers, statusFilter, categoryFilter, search])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Suppliers
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Manufacturers and trading partners that supply the distributor. Reliability,
          lead time, and payment terms are tracked per supplier and used by the
          procurement engine.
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
            placeholder="Search supplier or code"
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
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | Supplier["status"])}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="under_review">Under review</SelectItem>
            <SelectItem value="blacklisted">Blacklisted</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No suppliers match"
          description="Adjust the filters to broaden the view."
        />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Categories</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Lead time</TableHead>
                <TableHead>On-time</TableHead>
                <TableHead>Partial rate</TableHead>
                <TableHead>Payment terms</TableHead>
                <TableHead>Open POs</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => {
                const stat = stats.get(s.id) ?? { openPOs: 0, openValue: 0 }
                const contract = contracts.find((c) => c.supplier_id === s.id)
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {s.code}
                          {contract ? ` · ${contract.contract_no}` : ""}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {s.category.map((c) => (
                          <Badge
                            key={c}
                            variant="outline"
                            className="font-normal"
                          >
                            {c}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div className="font-medium">{s.contact_person}</div>
                      <div className="text-xs text-muted-foreground">
                        {s.email}
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {s.lead_time_days} days
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="text-sm tabular-nums">
                          {Math.round(s.on_time_rate * 100)}%
                        </span>
                        <Progress value={Math.round(s.on_time_rate * 100)} />
                      </div>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {Math.round(s.partial_fulfillment_rate * 100)}%
                    </TableCell>
                    <TableCell className="text-sm">{s.payment_terms}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium tabular-nums">
                          {stat.openPOs}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {formatCompactIDR(stat.openValue)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={s.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        render={<Link to="/contracts" />}
                      >
                        Contracts
                        <HugeiconsIcon
                          icon={ArrowRight02Icon}
                          strokeWidth={2}
                        />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
            {filtered.length} suppliers, {suppliers.length} total
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function StatusBadge({ status }: { status: Supplier["status"] }) {
  if (status === "active") {
    return (
      <Badge
        variant="ghost"
        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      >
        <HugeiconsIcon
          icon={CheckmarkCircle02Icon}
          strokeWidth={2}
          className="size-3"
        />
        Active
      </Badge>
    )
  }
  if (status === "under_review") {
    return (
      <Badge
        variant="ghost"
        className="bg-amber-500/15 text-amber-800 dark:text-amber-200"
      >
        <HugeiconsIcon
          icon={Alert02Icon}
          strokeWidth={2}
          className="size-3"
        />
        Under review
      </Badge>
    )
  }
  return (
    <Badge variant="ghost" className="bg-destructive/10 text-destructive">
      <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} className="size-3" />
      Blacklisted
    </Badge>
  )
}
