import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight02Icon,
  CalendarCheckIn01Icon,
  ChartIcon,
  CheckmarkCircle02Icon,
  Alert02Icon,
} from "@hugeicons/core-free-icons"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useMockStore } from "@/mocks/state"
import type { ProcurementCategory } from "@/mocks/types"

import { cn } from "@/lib/utils"
import { formatCompactIDR } from "@/components/dc/format"

export const Route = createFileRoute("/reconciliation")({
  component: LeadTimeForecastingPage,
})

const CATEGORIES: ProcurementCategory[] = [
  "Personal Care",
  "Food & Bev",
  "Home Care",
  "Beverages",
]

function LeadTimeForecastingPage() {
  const suppliers = useMockStore((s) => s.suppliers)
  const skus = useMockStore((s) => s.skus)
  const inventory = useMockStore((s) => s.inventory)
  const pos = useMockStore((s) => s.pos)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Lead-time Forecasting
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Procurement planning view. Heatmap of supplier lead times by category,
          calendar of expected deliveries, supplier scorecards, and a
          days-of-stock forecast that highlights categories at risk of stock-out.
        </p>
      </header>

      <Tabs defaultValue="heatmap" className="grid gap-4">
        <TabsList>
          <TabsTrigger value="heatmap">Lead time heatmap</TabsTrigger>
          <TabsTrigger value="calendar">Procurement calendar</TabsTrigger>
          <TabsTrigger value="scorecard">Supplier scorecards</TabsTrigger>
          <TabsTrigger value="forecast">Days-of-stock forecast</TabsTrigger>
        </TabsList>

        <TabsContent value="heatmap">
          <HeatmapView suppliers={suppliers} skus={skus} />
        </TabsContent>

        <TabsContent value="calendar">
          <CalendarView pos={pos} suppliers={suppliers} />
        </TabsContent>

        <TabsContent value="scorecard">
          <ScorecardView suppliers={suppliers} />
        </TabsContent>

        <TabsContent value="forecast">
          <ForecastView skus={skus} inventory={inventory} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function HeatmapView({
  suppliers,
  skus,
}: {
  suppliers: ReturnType<typeof useMockStore.getState>["suppliers"]
  skus: ReturnType<typeof useMockStore.getState>["skus"]
}) {
  // For each supplier, compute the average lead time per category they cover.
  const cells = React.useMemo(() => {
    const matrix = new Map<string, Map<string, number>>()
    for (const supplier of suppliers) {
      const row = new Map<string, number>()
      const supplierSkus = skus.filter((s) => s.supplier_id === supplier.id)
      const cats = new Set(supplierSkus.map((s) => s.procurement_category))
      for (const cat of cats) {
        // Simple model: lead time = supplier base + small category jitter
        const jitter =
          cat === "Beverages" ? -1 : cat === "Home Care" ? 1 : cat === "Personal Care" ? 0 : 1
        row.set(cat, Math.max(2, supplier.lead_time_days + jitter))
      }
      matrix.set(supplier.id, row)
    }
    return matrix
  }, [suppliers, skus])

  const cellTone = (days: number | undefined): string => {
    if (days == null) return "bg-muted/30 text-muted-foreground"
    if (days < 7) return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
    if (days <= 14) return "bg-amber-500/15 text-amber-800 dark:text-amber-200"
    return "bg-destructive/10 text-destructive"
  }

  return (
    <Card className="overflow-x-auto p-0">
      <CardHeader>
        <CardTitle className="text-base">
          Average lead time by supplier and category
        </CardTitle>
        <CardDescription>
          Green &lt; 7 days, amber 7–14 days, red &gt; 14 days. Empty cells mean
          the supplier does not currently carry that category.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">
                Supplier
              </th>
              {CATEGORIES.map((cat) => (
                <th
                  key={cat}
                  className="px-3 py-2 text-left font-medium text-muted-foreground"
                >
                  {cat}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => {
              const row = cells.get(s.id)
              return (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{s.name}</td>
                  {CATEGORIES.map((cat) => {
                    const v = row?.get(cat)
                    return (
                      <td key={cat} className="px-1 py-1">
                        <div
                          className={cn(
                            "rounded-xl px-3 py-2 text-center tabular-nums",
                            cellTone(v),
                          )}
                        >
                          {v == null ? "—" : `${v} d`}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}

function CalendarView({
  pos,
  suppliers,
}: {
  pos: ReturnType<typeof useMockStore.getState>["pos"]
  suppliers: ReturnType<typeof useMockStore.getState>["suppliers"]
}) {
  // Group POs by ISO week of delivery_window_start.
  const weeks = React.useMemo(() => {
    const map = new Map<string, typeof pos>()
    for (const po of pos) {
      if (po.status === "draft" || po.status === "cancelled") continue
      const d = new Date(po.delivery_window_start)
      const key = `${d.getFullYear()}-W${String(
        Math.ceil(
          ((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) /
            86_400_000 +
            new Date(d.getFullYear(), 0, 1).getDay() +
            1) /
            7,
        ),
      ).padStart(2, "0")}`
      const arr = map.get(key) ?? []
      arr.push(po)
      map.set(key, arr)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [pos])

  return (
    <Card className="p-0">
      <CardHeader>
        <CardTitle className="text-base">
          Expected deliveries by week
        </CardTitle>
        <CardDescription>
          Confirmed delivery windows aggregated. Use this to time receiving
          capacity and avoid clashes with the warehouse team.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3">
          {weeks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No upcoming deliveries in the current scenario.
            </p>
          ) : (
            weeks.map(([weekKey, weekPOs]) => (
              <div
                key={weekKey}
                className="rounded-2xl border border-border p-3"
              >
                <div className="mb-2 flex items-center gap-2">
                  <HugeiconsIcon
                    icon={CalendarCheckIn01Icon}
                    strokeWidth={2}
                    className="size-4 text-muted-foreground"
                  />
                  <span className="font-medium">{weekKey}</span>
                  <Badge variant="outline" className="font-normal">
                    {weekPOs.length} POs
                  </Badge>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {weekPOs.map((po) => (
                    <Link
                      key={po.id}
                      to="/po/$poId" params={{ poId: po.id }}
                      className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-sm transition-colors hover:bg-muted/40"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">{po.id}</span>
                        <span className="text-xs text-muted-foreground">
                          {suppliers.find((s) => s.id === po.supplier_id)?.name}
                        </span>
                      </div>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatCompactIDR(po.total_value_idr)}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ScorecardView({
  suppliers,
}: {
  suppliers: ReturnType<typeof useMockStore.getState>["suppliers"]
}) {
  return (
    <Card className="p-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead>On-time delivery</TableHead>
            <TableHead>Avg vs promised lead time</TableHead>
            <TableHead>Partial fulfillment rate</TableHead>
            <TableHead>Price variance vs contract</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.map((s, i) => {
            const promised = s.lead_time_days
            const actual = promised + (i % 3 === 0 ? 2 : i % 3 === 1 ? 0 : -1)
            const priceVarPct = ((i * 13) % 11) - 4 // -4 to +6 jitter
            return (
              <TableRow key={s.id}>
                <TableCell>
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.code}</div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={Math.round(s.on_time_rate * 100)} className="w-32" />
                    <span className="tabular-nums">
                      {Math.round(s.on_time_rate * 100)}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="tabular-nums">
                  Promised {promised} d, actual {actual} d{" "}
                  {actual > promised ? (
                    <Badge variant="destructive" className="ml-1 font-normal">
                      +{actual - promised} d
                    </Badge>
                  ) : actual < promised ? (
                    <Badge
                      variant="ghost"
                      className="ml-1 bg-emerald-500/10 text-emerald-700 font-normal"
                    >
                      {actual - promised} d
                    </Badge>
                  ) : null}
                </TableCell>
                <TableCell className="tabular-nums">
                  {Math.round(s.partial_fulfillment_rate * 100)}%
                </TableCell>
                <TableCell className="tabular-nums">
                  {priceVarPct === 0 ? (
                    <span className="text-muted-foreground">On contract</span>
                  ) : priceVarPct > 0 ? (
                    <span className="text-destructive">+{priceVarPct}%</span>
                  ) : (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      {priceVarPct}%
                    </span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}

function ForecastView({
  skus,
  inventory,
}: {
  skus: ReturnType<typeof useMockStore.getState>["skus"]
  inventory: ReturnType<typeof useMockStore.getState>["inventory"]
}) {
  // Aggregate days-of-stock by category.
  const aggregates = React.useMemo(() => {
    const map = new Map<
      ProcurementCategory,
      { totalCover: number; count: number; lowest: number }
    >()
    for (const sku of skus) {
      const inv = inventory.find((r) => r.sku_id === sku.id)
      if (!inv) continue
      const cur = map.get(sku.procurement_category) ?? {
        totalCover: 0,
        count: 0,
        lowest: Infinity,
      }
      cur.totalCover += inv.days_of_cover
      cur.count += 1
      cur.lowest = Math.min(cur.lowest, inv.days_of_cover)
      map.set(sku.procurement_category, cur)
    }
    return Array.from(map.entries()).map(([cat, v]) => ({
      category: cat,
      avgCover: v.count === 0 ? 0 : v.totalCover / v.count,
      lowestCover: v.lowest === Infinity ? 0 : v.lowest,
    }))
  }, [skus, inventory])

  return (
    <Card className="p-0">
      <CardHeader>
        <CardTitle className="text-base">
          Days of stock remaining by category
        </CardTitle>
        <CardDescription>
          Categories with average cover below 14 days are flagged. Use Suggest
          PO to trigger a new procurement engine run.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Separator className="mb-4" />
        <div className="grid gap-3">
          {aggregates.map((row) => {
            const lowRisk = row.avgCover < 14
            return (
              <div
                key={row.category}
                className="rounded-2xl border border-border p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium">{row.category}</div>
                    <div className="text-xs text-muted-foreground">
                      Lowest SKU at {row.lowestCover.toFixed(1)} days of cover
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums">
                      {row.avgCover.toFixed(1)} d avg
                    </span>
                    {lowRisk ? (
                      <Badge
                        variant="ghost"
                        className="bg-destructive/10 text-destructive font-normal"
                      >
                        <HugeiconsIcon
                          icon={Alert02Icon}
                          strokeWidth={2}
                          className="size-3"
                        />
                        Stock-out risk
                      </Badge>
                    ) : (
                      <Badge
                        variant="ghost"
                        className="bg-emerald-500/10 text-emerald-700 font-normal"
                      >
                        <HugeiconsIcon
                          icon={CheckmarkCircle02Icon}
                          strokeWidth={2}
                          className="size-3"
                        />
                        Healthy
                      </Badge>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      render={<Link to="/suggested-orders" />}
                    >
                      Suggest PO
                      <HugeiconsIcon
                        icon={ArrowRight02Icon}
                        strokeWidth={2}
                      />
                    </Button>
                  </div>
                </div>
                <Progress
                  value={Math.min(100, (row.avgCover / 30) * 100)}
                  className="mt-3"
                />
              </div>
            )
          })}
        </div>
        <Separator className="my-4" />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Based on inferred on-hand vs. default burn rate per SKU.</span>
          <span className="flex items-center gap-1">
            <HugeiconsIcon icon={ChartIcon} strokeWidth={2} className="size-3" />
            Burn rate model
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
