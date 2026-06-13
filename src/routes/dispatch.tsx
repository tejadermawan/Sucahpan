import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowRight02Icon,
  CheckmarkBadge01Icon,
  Cancel01Icon,
  Comment01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import type { ApprovalStep, PurchaseOrder } from "@/mocks/types"

import {
  ApprovalStepBadge,
  POStatusBadge,
  TierBadge,
} from "@/components/dc/status-badge"
import { formatCompactIDR, formatRelative } from "@/components/dc/format"
import { supplierName } from "@/components/dc/selectors"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/dispatch")({
  component: POApprovalsPage,
})

type Action = "approve" | "reject" | "request-info"

function POApprovalsPage() {
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const users = useMockStore((s) => s.users)
  const messages = useMockStore((s) => s.messages)
  const approveStep = useMockStore((s) => s.approveStep)
  const rejectStep = useMockStore((s) => s.rejectStep)
  const requestInfo = useMockStore((s) => s.requestInfo)

  const me = useMockStore((s) => s.currentRole)
  const meId = React.useMemo(() => {
    if (me === "procurement-manager") return "user-budi"
    if (me === "finance-approver") return "user-finance-arif"
    if (me === "vp-operations") return "user-hadi"
    if (me === "procurement-supervisor") return "user-sari"
    return "user-budi"
  }, [me])

  const [tab, setTab] = React.useState<"mine" | "all" | "approved" | "rejected">("mine")
  const [expanded, setExpanded] = React.useState<string | null>(null)
  const [actionDialog, setActionDialog] = React.useState<{
    poId: string
    action: Action
  } | null>(null)
  const [actionNote, setActionNote] = React.useState("")

  const visible = React.useMemo(() => {
    if (tab === "mine") {
      return pos.filter(
        (p) =>
          p.status === "pending_approval" &&
          p.approval_chain.some(
            (s) => s.status === "pending" && s.approver_user_id === meId,
          ),
      )
    }
    if (tab === "all") {
      return pos.filter((p) => p.status === "pending_approval")
    }
    if (tab === "approved") {
      return pos.filter(
        (p) =>
          p.status !== "draft" &&
          p.status !== "cancelled" &&
          p.status !== "pending_approval" &&
          p.approval_chain.some(
            (s) => s.status === "approved" && s.approver_user_id === meId,
          ),
      )
    }
    return pos.filter((p) =>
      p.approval_chain.some(
        (s) => s.status === "rejected" && s.approver_user_id === meId,
      ),
    )
  }, [pos, tab, meId])

  const daysWaiting = (po: PurchaseOrder): number => {
    if (!po.submitted_at) return 0
    const submitted = new Date(po.submitted_at).getTime()
    const now = Date.now()
    return Math.max(0, Math.floor((now - submitted) / 86_400_000))
  }

  const handleAction = () => {
    if (!actionDialog) return
    const { poId, action } = actionDialog
    if (action === "approve") {
      approveStep({
        poId,
        approverUserId: meId,
        comment: actionNote.trim() || undefined,
      })
      toast.success(`${poId} approved`)
    } else if (action === "reject") {
      if (actionNote.trim().length === 0) {
        toast.error("Rejection requires a reason.")
        return
      }
      rejectStep({ poId, approverUserId: meId, reason: actionNote.trim() })
      toast.success(`${poId} rejected, returned to drafter`)
    } else {
      if (actionNote.trim().length === 0) {
        toast.error("Add a question to send back to the requester.")
        return
      }
      requestInfo(poId, meId, actionNote.trim())
      toast.success("Info request sent to requester")
    }
    setActionDialog(null)
    setActionNote("")
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          PO Approvals
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Layered approval queue. Tier 1 self-approves. Tier 2 requires
          Procurement Manager. Tier 3 adds Finance Manager. Tier 4 requires the
          full chain through VP Operations.
        </p>
      </header>

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <TierLegend tier={1} desc="< Rp 10jt, self-approve" />
        <TierLegend tier={2} desc="Rp 10–50jt, Procurement Manager" />
        <TierLegend tier={3} desc="Rp 50–200jt, + Finance Manager" />
        <TierLegend tier={4} desc="> Rp 200jt, + VP Operations" />
      </section>

      <div className="mb-4">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="mine">
              Awaiting me
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {pos.filter(
                  (p) =>
                    p.status === "pending_approval" &&
                    p.approval_chain.some(
                      (s) =>
                        s.status === "pending" && s.approver_user_id === meId,
                    ),
                ).length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="all">
              All pending
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {pos.filter((p) => p.status === "pending_approval").length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="approved">My approvals</TabsTrigger>
            <TabsTrigger value="rejected">Rejected by me</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={tab === "mine" ? "Queue is clear" : "Nothing here"}
          description={
            tab === "mine"
              ? "No POs are blocked on your sign-off. Switch to All pending to see what's moving through the chain."
              : "Switch tabs to view POs in another state."
          }
          action={
            <Button variant="outline" render={<Link to="/" />}>
              Back to Today
            </Button>
          }
        />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Requested by</TableHead>
                <TableHead>Current approver</TableHead>
                <TableHead>Days waiting</TableHead>
                <TableHead className="w-72" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((po) => {
                const currentStep = po.approval_chain.find(
                  (s) => s.status === "pending",
                )
                const requester =
                  users.find((u) => u.id === po.created_by)?.name ?? "Budi"
                const isExpanded = expanded === po.id
                const isMine = currentStep?.approver_user_id === meId
                const threadCount = messages.filter(
                  (m) => m.po_id === po.id,
                ).length
                return (
                  <React.Fragment key={po.id}>
                    <TableRow
                      className="cursor-pointer"
                      onClick={() =>
                        setExpanded((cur) => (cur === po.id ? null : po.id))
                      }
                    >
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{po.id}</span>
                          <div className="mt-1 flex items-center gap-1">
                            <TierBadge tier={po.approval_tier} />
                            <POStatusBadge status={po.status} />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{supplierName(suppliers, po.supplier_id)}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatCompactIDR(po.total_value_idr)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-normal">
                          {po.category}
                        </Badge>
                      </TableCell>
                      <TableCell>{requester}</TableCell>
                      <TableCell>
                        {currentStep ? (
                          <div className="text-sm">
                            <div className="font-medium">
                              {currentStep.approver_name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {currentStep.approver_role}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Complete
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {daysWaiting(po)} d
                      </TableCell>
                      <TableCell className="text-right">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isMine ? (
                            <>
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() =>
                                  setActionDialog({
                                    poId: po.id,
                                    action: "approve",
                                  })
                                }
                              >
                                <HugeiconsIcon
                                  icon={CheckmarkBadge01Icon}
                                  strokeWidth={2}
                                  className="size-3.5"
                                />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setActionDialog({
                                    poId: po.id,
                                    action: "request-info",
                                  })
                                }
                              >
                                <HugeiconsIcon
                                  icon={Comment01Icon}
                                  strokeWidth={2}
                                  className="size-3.5"
                                />
                                Info
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() =>
                                  setActionDialog({
                                    poId: po.id,
                                    action: "reject",
                                  })
                                }
                              >
                                <HugeiconsIcon
                                  icon={Cancel01Icon}
                                  strokeWidth={2}
                                  className="size-3.5"
                                />
                                Reject
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                            >
                              View
                              <HugeiconsIcon
                                icon={ArrowRight02Icon}
                                strokeWidth={2}
                              />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                    {isExpanded ? (
                      <TableRow>
                        <TableCell colSpan={8} className="bg-muted/30">
                          <ApprovalChainView chain={po.approval_chain} />
                          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                            <span>
                              Submitted {formatRelative(po.submitted_at)}, {threadCount}{" "}
                              message{threadCount === 1 ? "" : "s"} on thread
                            </span>
                            <Button
                              variant="link"
                              size="sm"
                              render={<Link to="/po/$poId" params={{ poId: po.id }} />}
                            >
                              Open full PO detail
                              <HugeiconsIcon
                                icon={ArrowRight02Icon}
                                strokeWidth={2}
                              />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </React.Fragment>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <Dialog
        open={!!actionDialog}
        onOpenChange={(o) => {
          if (!o) {
            setActionDialog(null)
            setActionNote("")
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action === "approve"
                ? `Approve ${actionDialog.poId}`
                : actionDialog?.action === "reject"
                  ? `Reject ${actionDialog.poId}`
                  : `Request info on ${actionDialog?.poId}`}
            </DialogTitle>
            <DialogDescription>
              {actionDialog?.action === "approve"
                ? "An optional comment is recorded on the audit log. The PO advances to the next approver or, if you are the last, is sent to the supplier."
                : actionDialog?.action === "reject"
                  ? "A reason is required. The PO returns to the requester as a draft with your note attached."
                  : "Your question is posted on the PO thread back to the requester. The PO stays parked on your step until they respond."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="action-note">
              {actionDialog?.action === "reject"
                ? "Reason (required)"
                : "Note (optional)"}
            </Label>
            <Textarea
              id="action-note"
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder={
                actionDialog?.action === "reject"
                  ? "Volume looks high vs. last quarter, please re-validate forecast."
                  : "Optional comment for the audit log."
              }
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button onClick={handleAction}>
              {actionDialog?.action === "approve"
                ? "Approve"
                : actionDialog?.action === "reject"
                  ? "Reject and return"
                  : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ApprovalChainView({ chain }: { chain: ApprovalStep[] }) {
  return (
    <div className="flex items-center gap-3 overflow-x-auto py-2">
      {chain.map((step, i) => (
        <React.Fragment key={step.step}>
          <div className="flex min-w-44 flex-col rounded-2xl border border-border bg-background px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Step {step.step}
              </span>
              <ApprovalStepBadge status={step.status} />
            </div>
            <div className="mt-1 font-medium">{step.approver_role}</div>
            <div className="text-xs text-muted-foreground">
              {step.approver_name ?? "Unassigned"}
            </div>
            {step.comment ? (
              <p className="mt-1 text-xs italic text-muted-foreground line-clamp-2">
                "{step.comment}"
              </p>
            ) : null}
            {step.acted_at ? (
              <span className="mt-1 text-[11px] text-muted-foreground">
                {formatRelative(step.acted_at)}
              </span>
            ) : null}
          </div>
          {i < chain.length - 1 ? (
            <HugeiconsIcon
              icon={ArrowRight02Icon}
              strokeWidth={2}
              className="size-4 shrink-0 text-muted-foreground"
            />
          ) : null}
        </React.Fragment>
      ))}
    </div>
  )
}

function TierLegend({ tier, desc }: { tier: number; desc: string }) {
  return (
    <Card size="sm" className="shadow-none ring-1 ring-border">
      <CardHeader>
        <CardDescription>
          <TierBadge tier={tier} />
        </CardDescription>
        <CardTitle className="text-sm font-medium">{desc}</CardTitle>
      </CardHeader>
      <CardContent />
    </Card>
  )
}
