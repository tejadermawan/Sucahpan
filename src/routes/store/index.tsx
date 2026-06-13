import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight02Icon,
  CheckmarkBadge01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"
import * as React from "react"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useMockStore } from "@/mocks/state"
import { POStatusBadge, TierBadge } from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatRelative,
} from "@/components/dc/format"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/store/")({
  component: FinanceQueue,
})

function FinanceQueue() {
  const pos = useMockStore((s) => s.pos)
  const users = useMockStore((s) => s.users)
  const suppliers = useMockStore((s) => s.suppliers)
  const approveStep = useMockStore((s) => s.approveStep)
  const rejectStep = useMockStore((s) => s.rejectStep)

  const me = users.find((u) => u.role === "finance-approver")
  const meId = me?.id ?? "user-finance-arif"

  const mine = pos.filter(
    (p) =>
      p.status === "pending_approval" &&
      p.approval_chain.some(
        (s) => s.status === "pending" && s.approver_user_id === meId,
      ),
  )

  const [reject, setReject] = React.useState<string | null>(null)
  const [reason, setReason] = React.useState("")

  return (
    <div className="grid gap-4">
      <header>
        <h2 className="font-heading text-xl font-semibold">My approval queue</h2>
        <p className="text-sm text-muted-foreground">
          POs blocked on Finance sign-off. Tier 3 and Tier 4 POs flow through
          Finance after Procurement Manager approval.
        </p>
      </header>

      {mine.length === 0 ? (
        <EmptyState
          title="No POs waiting on Finance"
          description="When a Tier 3 or Tier 4 PO passes Procurement Manager review, it lands here."
        />
      ) : (
        <div className="grid gap-3">
          {mine.map((po) => {
            const supplier = suppliers.find((s) => s.id === po.supplier_id)
            return (
              <Card key={po.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{po.id}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {supplier?.name} · {po.category}
                      </p>
                      <p className="mt-1 text-sm">
                        Value:{" "}
                        <span className="font-medium tabular-nums">
                          {formatCompactIDR(po.total_value_idr)}
                        </span>{" "}
                        · Submitted {formatRelative(po.submitted_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <TierBadge tier={po.approval_tier} />
                      <POStatusBadge status={po.status} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                  >
                    Review detail
                    <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive"
                    onClick={() => setReject(po.id)}
                  >
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      strokeWidth={2}
                      className="size-3.5"
                    />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      approveStep({ poId: po.id, approverUserId: meId })
                      toast.success(`${po.id} approved`)
                    }}
                  >
                    <HugeiconsIcon
                      icon={CheckmarkBadge01Icon}
                      strokeWidth={2}
                      className="size-3.5"
                    />
                    Approve
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog
        open={!!reject}
        onOpenChange={(o) => {
          if (!o) {
            setReject(null)
            setReason("")
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {reject}</DialogTitle>
            <DialogDescription>
              A reason is required. The PO returns to the requester as a draft
              with your note attached.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Budget exceeded for the category this month."
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              disabled={reason.trim().length === 0}
              onClick={() => {
                if (reject) {
                  rejectStep({
                    poId: reject,
                    approverUserId: meId,
                    reason: reason.trim(),
                  })
                  toast.success(`${reject} rejected`)
                }
                setReject(null)
                setReason("")
              }}
            >
              Reject and return
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
