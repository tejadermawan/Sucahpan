import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import {
  POStatusBadge,
  TierBadge,
  discrepancyReasonLabel,
} from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatRelative,
} from "@/components/dc/format"
import { supplierName } from "@/components/dc/selectors"

export const Route = createFileRoute("/supervisor/")({
  component: ProcurementSupervisorPage,
})

function ProcurementSupervisorPage() {
  const pos = useMockStore((s) => s.pos)
  const suppliers = useMockStore((s) => s.suppliers)
  const discrepancies = useMockStore((s) => s.discrepancies)

  // Health by supplier (open POs + average lead time + discrepancy count)
  const supplierHealth = suppliers.map((s) => {
    const openPOs = pos.filter(
      (p) =>
        p.supplier_id === s.id &&
        p.status !== "draft" &&
        p.status !== "cancelled" &&
        p.status !== "fulfilled",
    )
    const value = openPOs.reduce((sum, p) => sum + p.total_value_idr, 0)
    const supplierDiscrepancies = discrepancies.filter((d) => {
      const po = pos.find((p) => p.id === d.po_id)
      return po?.supplier_id === s.id
    })
    return { supplier: s, openPOs, value, discrepancies: supplierDiscrepancies }
  })

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Senior Procurement
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Supplier health
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Cross-category snapshot of supplier reliability and open exposure.
        </p>
      </header>

      <section className="grid gap-4">
        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-base">Health by supplier</CardTitle>
            <CardDescription>
              Active POs, open value, on-time score, and any open discrepancies
              currently logged against the supplier.
            </CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Open POs</TableHead>
                <TableHead>Open value</TableHead>
                <TableHead>On-time</TableHead>
                <TableHead>Discrepancies</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {supplierHealth.map((row) => (
                <TableRow key={row.supplier.id}>
                  <TableCell>
                    <div className="font-medium">{row.supplier.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.supplier.code}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.openPOs.length}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCompactIDR(row.value)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={Math.round(row.supplier.on_time_rate * 100)}
                        className="w-24"
                      />
                      <span className="tabular-nums text-sm">
                        {Math.round(row.supplier.on_time_rate * 100)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {row.discrepancies.length > 0 ? (
                      <Badge
                        variant="ghost"
                        className="bg-destructive/10 text-destructive font-normal"
                      >
                        {row.discrepancies.length} open
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Clean
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="p-0">
          <CardHeader>
            <CardTitle className="text-base">Open exceptions</CardTitle>
            <CardDescription>
              Discrepancies that have not been resolved on receipt. Triage and
              follow up with the supplier or warehouse team.
            </CardDescription>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Logged</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {discrepancies.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-6 text-center text-sm text-muted-foreground"
                  >
                    No open discrepancies in this scenario.
                  </TableCell>
                </TableRow>
              ) : (
                discrepancies.map((d) => {
                  const po = pos.find((p) => p.id === d.po_id)
                  return (
                    <TableRow key={d.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{d.po_id}</span>
                          {po ? (
                            <>
                              <TierBadge tier={po.approval_tier} />
                              <POStatusBadge status={po.status} />
                            </>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        {po ? supplierName(suppliers, po.supplier_id) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="ghost"
                          className="bg-destructive/10 text-destructive font-normal"
                        >
                          <HugeiconsIcon
                            icon={Alert02Icon}
                            strokeWidth={2}
                            className="size-3"
                          />
                          {discrepancyReasonLabel(d.reason_code)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{d.note}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatRelative(d.created_at)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          render={<Link to="/po/$poId" params={{ poId: d.po_id }} />}
                        >
                          Open PO
                          <HugeiconsIcon
                            icon={ArrowRight02Icon}
                            strokeWidth={2}
                          />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  )
}
