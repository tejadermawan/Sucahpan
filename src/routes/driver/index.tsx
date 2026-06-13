import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight02Icon,
  Comment01Icon,
  PackageIcon,
} from "@hugeicons/core-free-icons"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useMockStore } from "@/mocks/state"
import { POStatusBadge } from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatDeliveryWindow,
} from "@/components/dc/format"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/driver/")({ component: SupplierHome })

function SupplierHome() {
  const users = useMockStore((s) => s.users)
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const messages = useMockStore((s) => s.messages)

  const me = users.find((u) => u.role === "supplier-contact")
  const supplier = suppliers.find((s) => s.id === me?.supplier_id)

  const myPOs = supplier
    ? pos
        .filter(
          (p) =>
            p.supplier_id === supplier.id &&
            (p.status === "sent" ||
              p.status === "acknowledged" ||
              p.status === "shipped" ||
              p.status === "partially_fulfilled"),
        )
        .sort(
          (a, b) =>
            +new Date(a.delivery_window_start) -
            +new Date(b.delivery_window_start),
        )
    : []

  if (!me || !supplier) {
    return (
      <EmptyState
        title="Sign in required"
        description="Supplier portal access requires a supplier user account."
        action={
          <Button variant="outline" render={<Link to="/driver/login" />}>
            Go to sign in
          </Button>
        }
      />
    )
  }

  return (
    <div className="grid gap-4">
      <header>
        <h2 className="font-heading text-xl font-semibold">
          POs from Distributor HQ Jakarta
        </h2>
        <p className="text-sm text-muted-foreground">
          Acknowledge receipt, confirm quantities, and reply on the negotiation
          thread. The procurement team sees every change in real time.
        </p>
      </header>

      {myPOs.length === 0 ? (
        <EmptyState
          title="No POs awaiting your acknowledgement"
          description="Once Procurement sends a PO, it appears here for confirmation."
        />
      ) : (
        <div className="grid gap-3">
          {myPOs.map((po) => {
            const threadCount = messages.filter((m) => m.po_id === po.id).length
            return (
              <Card key={po.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />
                        {po.id}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {po.category} · {po.incoterms} · {formatCompactIDR(po.total_value_idr)}
                      </p>
                    </div>
                    <POStatusBadge status={po.status} />
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <div className="text-sm">
                    <div className="font-medium">
                      {formatDeliveryWindow(
                        po.delivery_window_start,
                        po.delivery_window_end,
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Confirmed lead time: {po.lead_time_days} days
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-normal">
                      <HugeiconsIcon
                        icon={Comment01Icon}
                        strokeWidth={2}
                        className="size-3"
                      />
                      {threadCount}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                    >
                      Open
                      <HugeiconsIcon
                        icon={ArrowRight02Icon}
                        strokeWidth={2}
                      />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
