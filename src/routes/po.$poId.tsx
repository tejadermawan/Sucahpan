import * as React from "react"
import { createFileRoute, Link, useParams } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  Alert02Icon,
  Comment01Icon,
  Sent02Icon,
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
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
import type { MessageType, POLine } from "@/mocks/types"
import {
  ApprovalStepBadge,
  LineStatusBadge,
  MessageTypeBadge,
  POStatusBadge,
  TierBadge,
  discrepancyReasonLabel,
} from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatDeliveryWindow,
  formatIDR,
  formatRelative,
} from "@/components/dc/format"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/po/$poId")({
  component: PODetailPage,
})

function PODetailPage() {
  const { poId } = useParams({ from: "/po/$poId" })
  const pos = useMockStore((s) => s.pos)
  const poLines = useMockStore((s) => s.poLines)
  const messages = useMockStore((s) => s.messages)
  const suppliers = useMockStore((s) => s.suppliers)
  const skus = useMockStore((s) => s.skus)
  const discrepancies = useMockStore((s) => s.discrepancies)
  const role = useMockStore((s) => s.currentRole)
  const amendLine = useMockStore((s) => s.amendLine)
  const receiveLine = useMockStore((s) => s.receiveLine)
  const generateRemainderPO = useMockStore((s) => s.generateRemainderPO)
  const addMessage = useMockStore((s) => s.addMessage)
  const acknowledgePO = useMockStore((s) => s.acknowledgePO)
  const sendPO = useMockStore((s) => s.sendPO)

  const po = pos.find((p) => p.id === poId)
  if (!po) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <EmptyState
          title="PO not found"
          description="The PO you are looking for is not in the current scenario."
          action={
            <Button variant="outline" render={<Link to="/in-transit" />}>
              Back to Active POs
            </Button>
          }
        />
      </div>
    )
  }

  const lines = poLines.filter((l) => l.po_id === po.id)
  const supplier = suppliers.find((s) => s.id === po.supplier_id)
  const thread = messages
    .filter((m) => m.po_id === po.id)
    .sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp))
  const poDiscrepancies = discrepancies.filter((d) => d.po_id === po.id)

  const isSupplier = role === "supplier-contact"
  const senderRole: "procurement" | "supplier" = isSupplier
    ? "supplier"
    : "procurement"
  const senderName = isSupplier ? supplier?.contact_person ?? "Supplier" : "Budi Santoso"

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-3">
        <div>
          <Button
            variant="ghost"
            size="sm"
            render={<Link to="/in-transit" />}
            className="-ml-2"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} />
            Active POs
          </Button>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {po.category}
            </p>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              {po.id}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {supplier?.name ?? po.supplier_id} · {po.lead_time_days}-day lead
              time · {po.incoterms}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <POStatusBadge status={po.status} />
            <TierBadge tier={po.approval_tier} />
            {po.flagged_reason ? (
              <Badge variant="destructive" className="font-normal">
                <HugeiconsIcon
                  icon={Alert02Icon}
                  strokeWidth={2}
                  className="size-3"
                />
                flagged
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <section className="grid gap-3 md:grid-cols-4">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total value</CardDescription>
            <CardTitle className="font-heading text-xl tabular-nums">
              {formatIDR(po.total_value_idr)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Delivery window</CardDescription>
            <CardTitle className="text-base">
              {formatDeliveryWindow(
                po.delivery_window_start,
                po.delivery_window_end,
              )}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Submitted</CardDescription>
            <CardTitle className="text-base">
              {formatRelative(po.submitted_at)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Amendments</CardDescription>
            <CardTitle className="text-base tabular-nums">
              {po.amendment_count}
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      {po.status === "sent" && !isSupplier ? (
        <div className="mt-4">
          <Button
            variant="outline"
            onClick={() => {
              acknowledgePO(po.id)
              toast.success("Supplier acknowledgement recorded")
            }}
          >
            Mark as acknowledged by supplier (simulate)
          </Button>
        </div>
      ) : null}
      {po.status === "pending_approval" &&
      po.approval_chain.every((s) => s.status === "approved") &&
      !isSupplier ? (
        <div className="mt-4">
          <Button
            onClick={() => {
              sendPO({ poId: po.id })
              toast.success("PO sent to supplier")
            }}
          >
            Send to supplier
            <HugeiconsIcon icon={Sent02Icon} strokeWidth={2} />
          </Button>
        </div>
      ) : null}

      <Separator className="my-8" />

      <section aria-label="Approval chain">
        <h2 className="font-heading text-xl font-semibold">Approval chain</h2>
        <div className="mt-3 flex items-center gap-3 overflow-x-auto py-2">
          {po.approval_chain.map((step, i) => (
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
                  <p className="mt-1 text-xs italic text-muted-foreground">
                    "{step.comment}"
                  </p>
                ) : null}
                {step.acted_at ? (
                  <span className="mt-1 text-[11px] text-muted-foreground">
                    {formatRelative(step.acted_at)}
                  </span>
                ) : null}
              </div>
              {i < po.approval_chain.length - 1 ? (
                <HugeiconsIcon
                  icon={ArrowRight02Icon}
                  strokeWidth={2}
                  className="size-4 shrink-0 text-muted-foreground"
                />
              ) : null}
            </React.Fragment>
          ))}
        </div>
      </section>

      <Separator className="my-8" />

      <section aria-label="Line items">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-xl font-semibold">Line items</h2>
            <p className="text-sm text-muted-foreground">
              Ordered, supplier-confirmed, and received quantities with variance.
            </p>
          </div>
          {po.status === "partially_fulfilled" && !isSupplier ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const newId = generateRemainderPO(po.id)
                if (newId) {
                  toast.success(`Remainder PO ${newId} drafted`, {
                    description: "Open Suggested POs to review and re-source.",
                  })
                } else {
                  toast.info("Nothing to re-order on this PO")
                }
              }}
            >
              Generate remainder PO
              <HugeiconsIcon icon={ArrowRight02Icon} strokeWidth={2} />
            </Button>
          ) : null}
        </div>

        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Ordered</TableHead>
                <TableHead>Supplier confirmed</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Unit price</TableHead>
                <TableHead>Subtotal</TableHead>
                <TableHead>Fulfillment</TableHead>
                <TableHead>Variance</TableHead>
                <TableHead className="w-32" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {lines.map((l) => {
                const sku = skus.find((s) => s.id === l.sku_id)
                const confirmed = l.confirmed_qty ?? 0
                const ordered = l.ordered_qty
                const received = l.received_qty
                const variance = received - ordered
                return (
                  <PORow
                    key={l.sku_id}
                    line={l}
                    skuName={sku?.name ?? l.sku_id}
                    skuCode={sku?.code ?? ""}
                    confirmed={confirmed}
                    ordered={ordered}
                    received={received}
                    variance={variance}
                    canEditConfirm={isSupplier && (po.status === "sent" || po.status === "acknowledged")}
                    canReceive={
                      !isSupplier &&
                      (po.status === "shipped" ||
                        po.status === "acknowledged" ||
                        po.status === "partially_fulfilled")
                    }
                    onAmend={(qty) =>
                      amendLine({
                        poId: po.id,
                        skuId: l.sku_id,
                        confirmedQty: qty,
                      })
                    }
                    onReceive={(qty, reason, note) =>
                      receiveLine({
                        poId: po.id,
                        skuId: l.sku_id,
                        receivedQty: qty,
                        discrepancyReason: reason,
                        discrepancyNote: note,
                      })
                    }
                  />
                )
              })}
            </TableBody>
          </Table>
        </Card>
      </section>

      {poDiscrepancies.length > 0 ? (
        <>
          <Separator className="my-8" />
          <section aria-label="Discrepancies">
            <h2 className="font-heading text-xl font-semibold">Discrepancies</h2>
            <Card className="mt-3 p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Reason</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Logged</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {poDiscrepancies.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell>
                        <Badge
                          variant="ghost"
                          className="bg-destructive/10 text-destructive font-normal"
                        >
                          {discrepancyReasonLabel(d.reason_code)}
                        </Badge>
                      </TableCell>
                      <TableCell>{d.note}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatRelative(d.created_at)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </section>
        </>
      ) : null}

      <Separator className="my-8" />

      <section aria-label="Negotiation thread">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-heading text-xl font-semibold">
              Negotiation thread
            </h2>
            <p className="text-sm text-muted-foreground">
              Structured message log between Procurement and Supplier.
            </p>
          </div>
          <Badge variant="outline" className="font-normal">
            <HugeiconsIcon
              icon={Comment01Icon}
              strokeWidth={2}
              className="size-3"
            />
            {thread.length} messages
          </Badge>
        </div>

        <Card>
          <CardContent className="flex flex-col gap-3">
            {thread.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No messages yet. Start the conversation with an inquiry or
                confirmation.
              </p>
            ) : (
              thread.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))
            )}
            <Composer
              onSend={(type, content) => {
                addMessage({
                  poId: po.id,
                  senderRole,
                  senderName,
                  type,
                  content,
                })
                toast.success("Message posted to thread")
              }}
            />
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function PORow({
  line,
  skuName,
  skuCode,
  confirmed,
  ordered,
  received,
  variance,
  canEditConfirm,
  canReceive,
  onAmend,
  onReceive,
}: {
  line: POLine
  skuName: string
  skuCode: string
  confirmed: number
  ordered: number
  received: number
  variance: number
  canEditConfirm: boolean
  canReceive: boolean
  onAmend: (qty: number) => void
  onReceive: (qty: number, reason?: import("@/mocks/types").DiscrepancyReason, note?: string) => void
}) {
  const [confirmDraft, setConfirmDraft] = React.useState(confirmed)
  const [receiveDraft, setReceiveDraft] = React.useState(received)
  const [receiveDialog, setReceiveDialog] = React.useState(false)
  const pct = ordered === 0 ? 0 : Math.round((received / ordered) * 100)

  return (
    <>
      <TableRow>
        <TableCell>
          <div className="font-medium">{skuName}</div>
          <div className="text-xs text-muted-foreground">{skuCode}</div>
        </TableCell>
        <TableCell className="tabular-nums">{ordered}</TableCell>
        <TableCell>
          {canEditConfirm ? (
            <div className="flex items-center gap-1">
              <Input
                type="number"
                value={confirmDraft}
                onChange={(e) => setConfirmDraft(Number(e.target.value))}
                className="w-20 tabular-nums"
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onAmend(confirmDraft)}
              >
                Save
              </Button>
            </div>
          ) : (
            <span className="tabular-nums">
              {line.confirmed_qty == null ? "—" : confirmed}
            </span>
          )}
        </TableCell>
        <TableCell className="tabular-nums">{received}</TableCell>
        <TableCell className="tabular-nums">
          {formatCompactIDR(line.unit_price)}
        </TableCell>
        <TableCell className="tabular-nums">
          {formatCompactIDR(line.unit_price * ordered)}
        </TableCell>
        <TableCell>
          <div className="flex flex-col gap-1">
            <LineStatusBadge status={line.fulfillment_status} />
            <Progress value={pct} className="h-1.5" />
          </div>
        </TableCell>
        <TableCell>
          {variance === 0 ? (
            <span className="text-xs text-muted-foreground">On plan</span>
          ) : variance < 0 ? (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              {variance} units short
            </span>
          ) : (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              +{variance} over
            </span>
          )}
          {line.discrepancy_note ? (
            <div className="mt-1 text-[11px] text-destructive">
              {line.discrepancy_note}
            </div>
          ) : null}
        </TableCell>
        <TableCell className="text-right">
          {canReceive ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setReceiveDraft(ordered)
                setReceiveDialog(true)
              }}
            >
              Receive
            </Button>
          ) : null}
        </TableCell>
      </TableRow>
      {receiveDialog ? (
        <TableRow>
          <TableCell colSpan={9} className="bg-muted/30">
            <ReceiveForm
              ordered={ordered}
              defaultReceived={receiveDraft}
              onCancel={() => setReceiveDialog(false)}
              onConfirm={(qty, reason, note) => {
                onReceive(qty, reason, note)
                setReceiveDialog(false)
              }}
            />
          </TableCell>
        </TableRow>
      ) : null}
    </>
  )
}

function ReceiveForm({
  ordered,
  defaultReceived,
  onCancel,
  onConfirm,
}: {
  ordered: number
  defaultReceived: number
  onCancel: () => void
  onConfirm: (
    qty: number,
    reason?: import("@/mocks/types").DiscrepancyReason,
    note?: string,
  ) => void
}) {
  const [qty, setQty] = React.useState(defaultReceived)
  const [reason, setReason] =
    React.useState<import("@/mocks/types").DiscrepancyReason | "none">("none")
  const [note, setNote] = React.useState("")
  const short = qty < ordered

  return (
    <div className="grid gap-3 md:grid-cols-4">
      <div className="grid gap-1">
        <Label>Received qty</Label>
        <Input
          type="number"
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="tabular-nums"
        />
        <span className="text-xs text-muted-foreground">
          Ordered {ordered}, {short ? "short" : "complete"}
        </span>
      </div>
      <div className="grid gap-1">
        <Label>Discrepancy reason</Label>
        <Select
          value={reason}
          onValueChange={(v) =>
            setReason(v as import("@/mocks/types").DiscrepancyReason | "none")
          }
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No discrepancy</SelectItem>
            <SelectItem value="short_shipped">Short shipped</SelectItem>
            <SelectItem value="damaged">Damaged</SelectItem>
            <SelectItem value="substituted">Substituted SKU</SelectItem>
            <SelectItem value="late">Late</SelectItem>
            <SelectItem value="wrong_sku">Wrong SKU</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1 md:col-span-2">
        <Label>Note</Label>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional context for warehouse and procurement."
        />
      </div>
      <div className="md:col-span-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          onClick={() =>
            onConfirm(qty, reason === "none" ? undefined : reason, note || undefined)
          }
        >
          Confirm receipt
        </Button>
      </div>
    </div>
  )
}

function MessageBubble({
  message,
}: {
  message: import("@/mocks/types").NegotiationMessage
}) {
  const fromProcurement = message.sender_role === "procurement"
  return (
    <div
      className={
        fromProcurement
          ? "flex flex-col items-start"
          : "flex flex-col items-end"
      }
    >
      <div
        className={
          fromProcurement
            ? "max-w-2xl rounded-2xl rounded-bl-sm border border-border bg-muted/40 px-4 py-3"
            : "max-w-2xl rounded-2xl rounded-br-sm border border-border bg-background px-4 py-3"
        }
      >
        <div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {message.sender_name}
          </span>
          <span>·</span>
          <MessageTypeBadge type={message.type} />
          <span>·</span>
          <span>{formatRelative(message.timestamp)}</span>
        </div>
        <p className="text-sm">{message.content}</p>
      </div>
    </div>
  )
}

function Composer({
  onSend,
}: {
  onSend: (type: MessageType, content: string) => void
}) {
  const [type, setType] = React.useState<MessageType>("inquiry")
  const [content, setContent] = React.useState("")

  return (
    <div className="mt-2 grid gap-2 rounded-2xl border border-border bg-background p-3">
      <div className="flex items-center gap-2">
        <Label className="text-xs text-muted-foreground">Message type</Label>
        <Select value={type} onValueChange={(v) => setType(v as MessageType)}>
          <SelectTrigger size="sm" className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="inquiry">Inquiry</SelectItem>
            <SelectItem value="price_negotiation">Price Negotiation</SelectItem>
            <SelectItem value="delivery_confirmation">
              Delivery Confirmation
            </SelectItem>
            <SelectItem value="amendment_request">Amendment Request</SelectItem>
            <SelectItem value="acknowledgement">Acknowledgement</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write a message to the counterparty..."
      />
      <div className="flex justify-end">
        <Button
          disabled={content.trim().length === 0}
          onClick={() => {
            onSend(type, content.trim())
            setContent("")
          }}
        >
          Post message
          <HugeiconsIcon icon={Sent02Icon} strokeWidth={2} />
        </Button>
      </div>
    </div>
  )
}

