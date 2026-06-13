import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight02Icon,
  Alert02Icon,
  SearchIcon,
  PackageIcon,
} from "@hugeicons/core-free-icons"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import type { POStatus, ProcurementCategory } from "@/mocks/types"

import { POStatusBadge } from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatDeliveryWindow,
  formatRelative,
} from "@/components/dc/format"
import {
  getActiveHqId,
  posForHq,
  progressForPO,
  supplierName,
} from "@/components/dc/selectors"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/in-transit")({
  component: ActivePOsPage,
})

const STAGES: { id: POStatus; label: string }[] = [
  { id: "sent", label: "Sent" },
  { id: "acknowledged", label: "Acknowledged" },
  { id: "in_production", label: "In Production" },
  { id: "shipped", label: "Shipped" },
  { id: "partially_fulfilled", label: "Partially Received" },
  { id: "fulfilled", label: "Closed" },
]

type View = "table" | "kanban"

function ActivePOsPage() {
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const poLines = useMockStore((s) => s.poLines)
  const discrepancies = useMockStore((s) => s.discrepancies)

  const state = useMockStore.getState()
  const activeHqId = getActiveHqId(state)
  const hqPOs = React.useMemo(
    () => posForHq(state, activeHqId),
    [pos, activeHqId, state],
  )

  const [view, setView] = React.useState<View>("table")
  const [search, setSearch] = React.useState("")
  const [supplierFilter, setSupplierFilter] = React.useState<string>("all")
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | ProcurementCategory
  >("all")
  const [statusFilter, setStatusFilter] = React.useState<"all" | "with_discrepancy" | "partial">("all")

  const inLifecycle = React.useMemo(
    () =>
      hqPOs.filter(
        (p) =>
          p.status !== "draft" &&
          p.status !== "pending_approval" &&
          p.status !== "cancelled",
      ),
    [hqPOs],
  )

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    return inLifecycle.filter((po) => {
      if (supplierFilter !== "all" && po.supplier_id !== supplierFilter)
        return false
      if (categoryFilter !== "all" && po.category !== categoryFilter)
        return false
      if (
        statusFilter === "with_discrepancy" &&
        !discrepancies.some((d) => d.po_id === po.id)
      )
        return false
      if (statusFilter === "partial" && po.status !== "partially_fulfilled")
        return false
      if (query) {
        const name = supplierName(suppliers, po.supplier_id).toLowerCase()
        if (!name.includes(query) && !po.id.toLowerCase().includes(query))
          return false
      }
      return true
    })
  }, [
    inLifecycle,
    supplierFilter,
    categoryFilter,
    statusFilter,
    search,
    discrepancies,
    suppliers,
  ])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              Active POs
            </h1>
            <p className="max-w-3xl text-sm text-muted-foreground">
              POs that are with suppliers, in production, in transit, or partially
              received. Switch to kanban to see lifecycle stages.
            </p>
          </div>
          <Tabs value={view} onValueChange={(v) => setView(v as View)}>
            <TabsList>
              <TabsTrigger value="table">Table</TabsTrigger>
              <TabsTrigger value="kanban">Kanban</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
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
            placeholder="Search supplier or PO"
            className="w-64 pl-9"
          />
        </div>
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
          onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
        >
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All fulfillment</SelectItem>
            <SelectItem value="partial">Partially fulfilled</SelectItem>
            <SelectItem value="with_discrepancy">With discrepancy</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No active POs match"
          description="Adjust filters or check the Suggested POs queue to push more orders into the lifecycle."
        />
      ) : view === "table" ? (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Delivery Window</TableHead>
                <TableHead>Value</TableHead>
                <TableHead className="w-44">Fulfillment</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((po) => {
                const prog = progressForPO(po, poLines)
                const hasDiscrepancy = discrepancies.some(
                  (d) => d.po_id === po.id,
                )
                return (
                  <TableRow key={po.id}>
                    <TableCell className="font-medium">
                      <Link to="/po/$poId" params={{ poId: po.id }} className="hover:underline">
                        {po.id}
                      </Link>
                      {hasDiscrepancy ? (
                        <Badge
                          variant="destructive"
                          className="ml-1 font-normal"
                        >
                          <HugeiconsIcon
                            icon={Alert02Icon}
                            strokeWidth={2}
                            className="size-3"
                          />
                          discrepancy
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      {supplierName(suppliers, po.supplier_id)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal">
                        {po.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <POStatusBadge status={po.status} />
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDeliveryWindow(
                        po.delivery_window_start,
                        po.delivery_window_end,
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCompactIDR(po.total_value_idr)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="tabular-nums">
                            {prog.received} / {prog.ordered}
                          </span>
                          <span className="tabular-nums">{prog.pct}%</span>
                        </div>
                        <Progress value={prog.pct} />
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                      >
                        Open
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
            {filtered.length} POs in view
          </CardContent>
        </Card>
      ) : (
        <KanbanView pos={filtered} suppliers={suppliers} />
      )}
    </div>
  )
}

function KanbanView({
  pos,
  suppliers,
}: {
  pos: ReturnType<typeof posForHq>
  suppliers: ReturnType<typeof useMockStore.getState>["suppliers"]
}) {
  const grouped: Record<POStatus, typeof pos> = {
    draft: [],
    pending_approval: [],
    sent: [],
    acknowledged: [],
    in_production: [],
    shipped: [],
    partially_fulfilled: [],
    fulfilled: [],
    cancelled: [],
  }
  for (const po of pos) grouped[po.status]?.push(po)

  return (
    <div className="grid gap-3 overflow-x-auto md:grid-cols-6">
      {STAGES.map((stage) => {
        const items = grouped[stage.id] ?? []
        return (
          <div
            key={stage.id}
            className="min-w-56 rounded-2xl border border-border bg-muted/30 p-2"
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {stage.label}
              </span>
              <Badge variant="outline" className="font-normal">
                {items.length}
              </Badge>
            </div>
            <div className="grid gap-2">
              {items.map((po) => (
                <Link
                  key={po.id}
                  to="/po/$poId" params={{ poId: po.id }}
                  className="block rounded-xl border border-border bg-background p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{po.id}</span>
                    <HugeiconsIcon
                      icon={PackageIcon}
                      strokeWidth={2}
                      className="size-3.5 text-muted-foreground"
                    />
                  </div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">
                    {supplierName(suppliers, po.supplier_id)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{po.category}</span>
                    <span className="tabular-nums">
                      {formatCompactIDR(po.total_value_idr)}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    Submitted {formatRelative(po.submitted_at)}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
