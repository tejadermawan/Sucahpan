import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight02Icon } from "@hugeicons/core-free-icons"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { useMockStore, selectKpiForPeriod } from "@/mocks/state"
import { DeltaBadge } from "@/components/exec/delta-badge"
import { TrendRow } from "@/components/exec/trend-row"
import { formatCompactIDR } from "@/components/dc/format"

export const Route = createFileRoute("/exec/")({
  component: ProcurementReportsPage,
})

function ProcurementReportsPage() {
  const [period, setPeriod] = React.useState<"today" | "7d" | "30d">("7d")
  const state = useMockStore.getState()
  const pos = useMockStore((s) => s.pos)
  const suppliers = useMockStore((s) => s.suppliers)
  const lines = useMockStore((s) => s.poLines)

  const kpi = React.useMemo(() => selectKpiForPeriod(state, period), [state, period])
  const prevKpi = React.useMemo(
    () => selectKpiForPeriod(state, period === "today" ? "7d" : period === "7d" ? "30d" : "30d"),
    [state, period],
  )

  // Spend by category
  const spendByCategory = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const po of pos) {
      if (po.status === "draft" || po.status === "cancelled") continue
      map.set(po.category, (map.get(po.category) ?? 0) + po.total_value_idr)
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [pos])

  const spendBySupplier = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const po of pos) {
      if (po.status === "draft" || po.status === "cancelled") continue
      map.set(
        po.supplier_id,
        (map.get(po.supplier_id) ?? 0) + po.total_value_idr,
      )
    }
    return Array.from(map.entries())
      .map(([id, val]) => ({
        supplier: suppliers.find((s) => s.id === id)?.name ?? id,
        value: val,
      }))
      .sort((a, b) => b.value - a.value)
  }, [pos, suppliers])

  const totalSpend = spendByCategory.reduce((s, [, v]) => s + v, 0)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            VP Operations
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Procurement Reports
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Procurement performance, spend mix, and supplier reliability.
          </p>
        </div>
        <Tabs value={period} onValueChange={(v) => setPeriod(v as typeof period)}>
          <TabsList>
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="7d">7 days</TabsTrigger>
            <TabsTrigger value="30d">30 days</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <section className="grid gap-3 md:grid-cols-4">
        <KpiCard
          label="Fill rate"
          value={`${kpi.fillRatePct}%`}
          delta={
            <DeltaBadge
              current={kpi.fillRatePct}
              previous={prevKpi.fillRatePct}
              betterDirection="up"
              unit="%"
            />
          }
          values={[78, 82, 85, 87, 84, 88, kpi.fillRatePct]}
        />
        <KpiCard
          label="On-time"
          value={`${kpi.onTimePct}%`}
          delta={
            <DeltaBadge
              current={kpi.onTimePct}
              previous={prevKpi.onTimePct}
              betterDirection="up"
              unit="%"
            />
          }
          values={[80, 84, 86, 85, 90, 89, kpi.onTimePct]}
        />
        <KpiCard
          label="Avg lead time"
          value={`${kpi.avgLeadTimeDays} d`}
          delta={
            <DeltaBadge
              current={kpi.avgLeadTimeDays}
              previous={prevKpi.avgLeadTimeDays}
              betterDirection="down"
              unit=" d"
            />
          }
          values={[12, 11, 10, 9, 11, 9, kpi.avgLeadTimeDays]}
        />
        <KpiCard
          label="Spend"
          value={formatCompactIDR(kpi.spendIdr)}
          delta={
            <DeltaBadge
              current={kpi.spendIdr / 1_000_000_000}
              previous={prevKpi.spendIdr / 1_000_000_000}
              betterDirection="down"
              unit=" M"
            />
          }
          values={[18, 22, 19, 25, 21, 24, kpi.spendIdr / 100_000_000]}
        />
      </section>

      <Separator className="my-8" />

      <section className="grid gap-4 md:grid-cols-2">
        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-base">Spend by category</CardTitle>
            <CardDescription>Across all non-cancelled POs.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {spendByCategory.map(([cat, value]) => {
                const pct = totalSpend === 0 ? 0 : Math.round((value / totalSpend) * 100)
                return (
                  <div key={cat} className="grid gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{cat}</span>
                      <span className="text-sm tabular-nums">
                        {formatCompactIDR(value)}{" "}
                        <span className="text-muted-foreground">({pct}%)</span>
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-base">Top suppliers by spend</CardTitle>
            <CardDescription>Concentration of purchasing volume.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Spend</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {spendBySupplier.slice(0, 8).map((row) => (
                  <TableRow key={row.supplier}>
                    <TableCell className="font-medium">{row.supplier}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatCompactIDR(row.value)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </section>

      <Separator className="my-8" />

      <section>
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-heading text-xl font-semibold">Open POs by status</h2>
            <p className="text-sm text-muted-foreground">
              Live snapshot across the lifecycle.
            </p>
          </div>
          <Button variant="outline" size="sm" render={<Link to="/in-transit" />}>
            Open Active POs
            <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
          </Button>
        </div>
        <Card className="mt-3 p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Total lines</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(
                [
                  "pending_approval",
                  "sent",
                  "acknowledged",
                  "shipped",
                  "partially_fulfilled",
                  "fulfilled",
                ] as const
              ).map((status) => {
                const subset = pos.filter((p) => p.status === status)
                const value = subset.reduce(
                  (s, p) => s + p.total_value_idr,
                  0,
                )
                const lineCount = lines.filter((l) =>
                  subset.some((p) => p.id === l.po_id),
                ).length
                return (
                  <TableRow key={status}>
                    <TableCell>
                      <Badge variant="outline" className="font-normal capitalize">
                        {status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{subset.length}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatCompactIDR(value)}
                    </TableCell>
                    <TableCell className="tabular-nums">{lineCount}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  )
}

function KpiCard({
  label,
  value,
  delta,
  values,
}: {
  label: string
  value: string
  delta: React.ReactNode
  values: number[]
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="font-heading text-3xl tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-end justify-between">
        <TrendRow values={values} />
        <div>{delta}</div>
      </CardContent>
    </Card>
  )
}
