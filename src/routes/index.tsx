import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Alert02Icon,
  ArrowRight02Icon,
  CheckmarkBadge01Icon,
} from "@hugeicons/core-free-icons"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useMockStore } from "@/mocks/state"
import { getDemoNow } from "@/mocks"
import { useSimulatedError } from "@/components/route-error"

import { POStatusBadge } from "@/components/dc/status-badge"
import { EmptyState } from "@/components/dc/empty-state"
import {
  formatClock,
  formatCompactIDR,
  formatLongDate,
  formatRelative,
} from "@/components/dc/format"
import {
  getActiveHqId,
  posForHq,
  supplierName,
} from "@/components/dc/selectors"

export const Route = createFileRoute("/")({ component: TodayPage })

function TodayPage() {
  const errorView = useSimulatedError()
  if (errorView) return errorView
  return <TodayPageInner />
}

function TodayPageInner() {
  const hqs = useMockStore((s) => s.hqs)
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const discrepancies = useMockStore((s) => s.discrepancies)

  const state = useMockStore.getState()
  const activeHqId = getActiveHqId(state)
  const hq = hqs.find((d) => d.id === activeHqId) ?? hqs[0]
  const me = "user-budi"

  const hqPOs = React.useMemo(
    () => posForHq(state, activeHqId),
    [pos, activeHqId, state],
  )

  const draftCount = hqPOs.filter((p) => p.status === "draft").length
  const pendingMine = hqPOs.filter(
    (p) =>
      p.status === "pending_approval" &&
      p.approval_chain.some(
        (s) => s.status === "pending" && s.approver_user_id === me,
      ),
  )
  const sentOrAck = hqPOs.filter(
    (p) => p.status === "sent" || p.status === "acknowledged",
  ).length
  const inFlight = hqPOs.filter(
    (p) => p.status === "shipped" || p.status === "in_production",
  ).length
  const partial = hqPOs.filter((p) => p.status === "partially_fulfilled").length
  const discrepancyCount = discrepancies.length

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {hq.name}
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
            Today at the HQ
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {formatLongDate(getDemoNow())}, {formatClock(getDemoNow().toISOString())} WIB.
            {" "}
            {hqPOs.length} active purchase orders across {suppliers.length} suppliers.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-normal">
            {draftCount} drafts awaiting submission
          </Badge>
          <Button
            variant="default"
            size="sm"
            render={<Link to="/suggested-orders" />}
          >
            Review Suggested POs
            <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
          </Button>
        </div>
      </header>

      <section
        aria-label="Procurement pipeline"
        className="grid grid-cols-2 gap-3 md:grid-cols-12"
      >
        <Card className="md:col-span-6">
          <CardHeader>
            <CardDescription>POs awaiting your approval</CardDescription>
            <CardTitle className="font-heading text-6xl font-semibold tabular-nums">
              {pendingMine.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex items-end justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Submitted POs where you sit on the approval chain.
            </p>
            <Button
              variant="outline"
              size="sm"
              render={<Link to="/dispatch" />}
            >
              Open approval queue
              <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3 md:col-span-6 md:grid-cols-2">
          <PipelineTile label="Sent / Acknowledged" value={sentOrAck} to="/in-transit" />
          <PipelineTile label="In production / shipped" value={inFlight} to="/in-transit" />
          <PipelineTile label="Partially fulfilled" value={partial} to="/in-transit" tone={partial > 0 ? "warn" : "neutral"} />
          <PipelineTile
            label="Open discrepancies"
            value={discrepancyCount}
            to="/in-transit"
            tone={discrepancyCount > 0 ? "warn" : "neutral"}
          />
        </div>
      </section>

      <Separator className="my-10" />

      <section aria-label="My approval queue" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Your approval queue
            </h2>
            <p className="text-sm text-muted-foreground">
              POs blocked on your sign-off. Open one to approve, reject, or request more info.
            </p>
          </div>
          <Badge variant={pendingMine.length > 0 ? "default" : "secondary"}>
            {pendingMine.length} waiting
          </Badge>
        </div>

        {pendingMine.length > 0 ? (
          <Card className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingMine.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="flex size-7 items-center justify-center rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300">
                          <HugeiconsIcon
                            icon={CheckmarkBadge01Icon}
                            strokeWidth={2}
                            className="size-3.5"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium">{po.id}</div>
                          <div className="text-xs text-muted-foreground">
                            Tier {po.approval_tier}, {po.category}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {supplierName(suppliers, po.supplier_id)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCompactIDR(po.total_value_idr)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatRelative(po.submitted_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                      >
                        Review
                        <HugeiconsIcon
                          icon={ArrowRight02Icon}
                          strokeWidth={2}
                        />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <EmptyState
            title="Approval queue is clear"
            description="No POs are waiting on your sign-off. The next submission run will route eligible POs to you."
          />
        )}
      </section>

      <Separator className="my-10" />

      <section aria-label="Recent discrepancies" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Open discrepancies
            </h2>
            <p className="text-sm text-muted-foreground">
              Short shipments, damages, and late deliveries flagged on receipt.
            </p>
          </div>
          <Badge variant={discrepancyCount > 0 ? "destructive" : "secondary"}>
            {discrepancyCount} open
          </Badge>
        </div>

        {discrepancies.length > 0 ? (
          <Card className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>PO</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Logged</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {discrepancies.slice(0, 6).map((d) => {
                  const po = pos.find((p) => p.id === d.po_id)
                  return (
                    <TableRow key={d.id}>
                      <TableCell>
                        <Link
                          to="/po/$poId" params={{ poId: d.po_id }}
                          className="font-medium hover:underline"
                        >
                          {d.po_id}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {po ? supplierName(suppliers, po.supplier_id) : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <HugeiconsIcon
                            icon={Alert02Icon}
                            strokeWidth={2}
                            className="size-3.5 text-destructive"
                          />
                          <span>{d.note}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatRelative(d.created_at)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>
        ) : (
          <EmptyState
            title="No open discrepancies"
            description="When receiving teams flag short shipments or damage, it shows up here for triage."
          />
        )}
      </section>

      <Separator className="my-10" />

      <section aria-label="Recent POs" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-semibold">Recent PO activity</h2>
            <p className="text-sm text-muted-foreground">
              Latest POs across all statuses.
            </p>
          </div>
          <Button variant="outline" size="sm" render={<Link to="/in-transit" />}>
            Open Active POs
            <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
          </Button>
        </div>

        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hqPOs.slice(0, 8).map((po) => (
                <TableRow key={po.id}>
                  <TableCell>
                    <Link
                      to="/po/$poId" params={{ poId: po.id }}
                      className="font-medium hover:underline"
                    >
                      {po.id}
                    </Link>
                  </TableCell>
                  <TableCell>{supplierName(suppliers, po.supplier_id)}</TableCell>
                  <TableCell>
                    <POStatusBadge status={po.status} />
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCompactIDR(po.total_value_idr)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatRelative(po.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  )
}

function PipelineTile({
  label,
  value,
  to,
  tone = "neutral",
}: {
  label: string
  value: number
  to: string
  tone?: "neutral" | "warn"
}) {
  return (
    <Card size="sm" className="shadow-none ring-1 ring-border">
      <CardContent className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{label}</span>
          <Link
            to={to}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Open
          </Link>
        </div>
        <span
          className={
            tone === "warn" && value > 0
              ? "font-heading text-3xl font-semibold tabular-nums text-destructive"
              : "font-heading text-3xl font-semibold tabular-nums"
          }
        >
          {value}
        </span>
      </CardContent>
    </Card>
  )
}
