import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  SearchIcon,
  MoreHorizontalIcon,
  ArrowRight02Icon,
  SortByDown01Icon,
  SortByUp01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import type { ProcurementCategory } from "@/mocks/types"

import { POStatusBadge, TierBadge } from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatDeliveryWindow,
  formatRelative,
} from "@/components/dc/format"
import {
  getActiveHqId,
  posForHq,
  supplierName,
} from "@/components/dc/selectors"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/suggested-orders")({
  component: SuggestedPOsPage,
})

type StatusFilter =
  | "all"
  | "draft"
  | "pending_approval"
  | "sent"
  | "acknowledged"
  | "partially_fulfilled"

type SortKey = "supplier" | "lines" | "total" | "lead" | "age"
type SortDir = "asc" | "desc"

function SuggestedPOsPage() {
  const navigate = useNavigate()
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const poLines = useMockStore((s) => s.poLines)
  const submitForApproval = useMockStore((s) => s.submitForApproval)
  const flagPOForReview = useMockStore((s) => s.flagPOForReview)

  const state = useMockStore.getState()
  const activeHqId = getActiveHqId(state)
  const hqPOs = React.useMemo(
    () => posForHq(state, activeHqId),
    [pos, activeHqId, state],
  )

  const linesByPO = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const l of poLines) map.set(l.po_id, (map.get(l.po_id) ?? 0) + 1)
    return map
  }, [poLines])

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("draft")
  const [search, setSearch] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | ProcurementCategory
  >("all")
  const [sortKey, setSortKey] = React.useState<SortKey>("total")
  const [sortDir, setSortDir] = React.useState<SortDir>("desc")
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [activeRow, setActiveRow] = React.useState<string | null>(null)
  const [submitBulkOpen, setSubmitBulkOpen] = React.useState(false)
  const [flagPoId, setFlagPoId] = React.useState<string | null>(null)
  const [flagNote, setFlagNote] = React.useState("")
  const searchRef = React.useRef<HTMLInputElement>(null)

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    const rows = hqPOs.filter((po) => {
      if (statusFilter !== "all" && po.status !== statusFilter) return false
      if (categoryFilter !== "all" && po.category !== categoryFilter)
        return false
      if (query) {
        const name = supplierName(suppliers, po.supplier_id).toLowerCase()
        if (!name.includes(query) && !po.id.toLowerCase().includes(query))
          return false
      }
      return true
    })

    return [...rows].sort((a, b) => {
      let cmp = 0
      if (sortKey === "supplier") {
        cmp = supplierName(suppliers, a.supplier_id).localeCompare(
          supplierName(suppliers, b.supplier_id),
        )
      } else if (sortKey === "lines") {
        cmp = (linesByPO.get(a.id) ?? 0) - (linesByPO.get(b.id) ?? 0)
      } else if (sortKey === "total") {
        cmp = a.total_value_idr - b.total_value_idr
      } else if (sortKey === "lead") {
        cmp = a.lead_time_days - b.lead_time_days
      } else {
        cmp =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      }
      return sortDir === "asc" ? cmp : -cmp
    })
  }, [
    hqPOs,
    statusFilter,
    categoryFilter,
    search,
    sortKey,
    sortDir,
    linesByPO,
    suppliers,
  ])

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const inField =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      if (e.key === "/" && !inField) {
        e.preventDefault()
        searchRef.current?.focus()
        return
      }
      if (inField) return

      if (e.key === "j") {
        e.preventDefault()
        if (filtered.length === 0) return
        setActiveRow((cur) => {
          const idx = cur ? filtered.findIndex((o) => o.id === cur) : -1
          return filtered[Math.min(idx + 1, filtered.length - 1)].id
        })
      } else if (e.key === "k") {
        e.preventDefault()
        if (filtered.length === 0) return
        setActiveRow((cur) => {
          const idx = cur ? filtered.findIndex((o) => o.id === cur) : 0
          return filtered[Math.max(idx - 1, 0)].id
        })
      } else if (e.key === "x") {
        if (!activeRow) return
        setSelected((cur) => {
          const next = new Set(cur)
          if (next.has(activeRow)) next.delete(activeRow)
          else next.add(activeRow)
          return next
        })
      } else if (e.key === "c") {
        if (selected.size > 0) setSubmitBulkOpen(true)
      }
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [filtered, activeRow, selected])

  const allSelected =
    filtered.length > 0 && filtered.every((o) => selected.has(o.id))
  const someSelected = filtered.some((o) => selected.has(o.id))

  const toggleAll = () => {
    setSelected((cur) => {
      const next = new Set(cur)
      if (allSelected) filtered.forEach((o) => next.delete(o.id))
      else filtered.forEach((o) => next.add(o.id))
      return next
    })
  }

  const toggleOne = (id: string) => {
    setSelected((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const runSubmit = (ids: string[]) => {
    const eligible = ids.filter((id) => {
      const po = hqPOs.find((p) => p.id === id)
      return po && po.status === "draft"
    })
    if (eligible.length === 0) {
      toast.info("Nothing to submit in the current selection.")
      return
    }
    submitForApproval({ poIds: eligible })
    setSelected(new Set())
    setSubmitBulkOpen(false)
    toast.success(`${eligible.length} POs submitted for approval`, {
      description: "Routed to the appropriate approver chain by tier.",
    })
  }

  const toggleSort = (key: SortKey) => {
    setSortKey((curKey) => {
      if (curKey === key) {
        setSortDir((d) => (d === "asc" ? "desc" : "asc"))
        return curKey
      }
      setSortDir("desc")
      return key
    })
  }

  const tabCount = (status: StatusFilter): number => {
    if (status === "all") return hqPOs.length
    return hqPOs.filter((p) => p.status === status).length
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Suggested Purchase Orders
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          The procurement engine proposes purchase orders based on distributor
          inventory levels, demand forecast, and supplier lead times. Review,
          adjust quantities, and submit for approval.
        </p>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        >
          <TabsList>
            <TabsTrigger value="all">
              All
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("all")}
              </span>
            </TabsTrigger>
            <TabsTrigger value="draft">
              Draft
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("draft")}
              </span>
            </TabsTrigger>
            <TabsTrigger value="pending_approval">
              Pending Approval
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("pending_approval")}
              </span>
            </TabsTrigger>
            <TabsTrigger value="sent">
              Sent
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("sent")}
              </span>
            </TabsTrigger>
            <TabsTrigger value="acknowledged">
              Acknowledged
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("acknowledged")}
              </span>
            </TabsTrigger>
            <TabsTrigger value="partially_fulfilled">
              Partially Fulfilled
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {tabCount("partially_fulfilled")}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <HugeiconsIcon
              icon={SearchIcon}
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search supplier or PO (press /)"
              className="w-64 pl-9"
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
        </div>
      </div>

      {selected.size > 0 ? (
        <div className="mb-3 flex items-center justify-between rounded-3xl border border-border bg-muted/40 px-4 py-2 text-sm">
          <span>
            <span className="font-medium">{selected.size}</span> selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>
            <Button size="sm" onClick={() => setSubmitBulkOpen(true)}>
              Submit for approval
            </Button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="Nothing to review"
          description="Switch tabs or change the category filter. New suggestions appear as the engine recomputes."
        />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={!allSelected && someSelected}
                    onCheckedChange={toggleAll}
                    aria-label="Select all in view"
                  />
                </TableHead>
                <SortableHead
                  label="Supplier"
                  active={sortKey === "supplier"}
                  dir={sortDir}
                  onClick={() => toggleSort("supplier")}
                />
                <TableHead>Category</TableHead>
                <SortableHead
                  label="Lines"
                  active={sortKey === "lines"}
                  dir={sortDir}
                  onClick={() => toggleSort("lines")}
                  className="text-right"
                />
                <SortableHead
                  label="Total"
                  active={sortKey === "total"}
                  dir={sortDir}
                  onClick={() => toggleSort("total")}
                  className="text-right"
                />
                <SortableHead
                  label="Lead Time"
                  active={sortKey === "lead"}
                  dir={sortDir}
                  onClick={() => toggleSort("lead")}
                />
                <TableHead>Delivery Window</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((po) => {
                const isActive = activeRow === po.id
                return (
                  <TableRow
                    key={po.id}
                    data-active={isActive ? "true" : undefined}
                    className={
                      isActive
                        ? "cursor-pointer bg-muted/50"
                        : "cursor-pointer"
                    }
                    onClick={() => {
                      setActiveRow(po.id)
                      navigate({ to: "/po/$poId", params: { poId: po.id } })
                    }}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected.has(po.id)}
                        onCheckedChange={() => toggleOne(po.id)}
                        aria-label={`Select ${po.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {supplierName(suppliers, po.supplier_id)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {po.id}
                          <TierBadge tier={po.approval_tier} className="ml-2" />
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-normal">
                        {po.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {linesByPO.get(po.id) ?? 0}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCompactIDR(po.total_value_idr)}
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {po.lead_time_days} days
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDeliveryWindow(
                        po.delivery_window_start,
                        po.delivery_window_end,
                      )}
                    </TableCell>
                    <TableCell>
                      <POStatusBadge status={po.status} />
                      {po.flagged_reason ? (
                        <Badge
                          variant="destructive"
                          className="ml-1 font-normal"
                        >
                          flagged
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Row actions"
                            />
                          }
                        >
                          <HugeiconsIcon
                            icon={MoreHorizontalIcon}
                            strokeWidth={2}
                          />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            disabled={po.status !== "draft"}
                            onClick={() => runSubmit([po.id])}
                          >
                            Submit for approval
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setFlagNote(po.flagged_reason ?? "")
                              setFlagPoId(po.id)
                            }}
                          >
                            Flag for review
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => navigate({ to: "/po/$poId", params: { poId: po.id } })}
                          >
                            Open detail
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <CardContent className="flex items-center justify-between border-t border-border py-3 text-xs text-muted-foreground">
            <span>{filtered.length} POs in view</span>
            <span>
              Shortcuts: j next, k prev, x select, c submit, / search
            </span>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={submitBulkOpen} onOpenChange={setSubmitBulkOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Submit {selected.size} POs for approval
            </AlertDialogTitle>
            <AlertDialogDescription>
              POs will be routed to the appropriate approver chain based on tier
              (value). Tier 1 self-approves; Tier 2+ requires Procurement
              Manager and possibly Finance and VP Operations sign-off.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={() => runSubmit(Array.from(selected))}>
              Submit for approval
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={!!flagPoId}
        onOpenChange={(o) => {
          if (!o) {
            setFlagPoId(null)
            setFlagNote("")
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Flag for review</DialogTitle>
            <DialogDescription>
              Add a short note for the approver or supplier-facing team.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="flag-note">Reason</Label>
            <Textarea
              id="flag-note"
              value={flagNote}
              onChange={(e) => setFlagNote(e.target.value)}
              placeholder="Quantity spike vs. last week, please confirm with category lead."
            />
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              disabled={flagNote.trim().length === 0}
              onClick={() => {
                if (flagPoId) {
                  flagPOForReview(flagPoId, flagNote.trim())
                  toast.success("PO flagged for review")
                }
                setFlagPoId(null)
                setFlagNote("")
              }}
            >
              Save flag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SortableHead({
  label,
  active,
  dir,
  onClick,
  className,
}: {
  label: string
  active: boolean
  dir: SortDir
  onClick: () => void
  className?: string
}) {
  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1 text-foreground/80 transition-colors hover:text-foreground"
      >
        {label}
        {active ? (
          <HugeiconsIcon
            icon={dir === "asc" ? SortByUp01Icon : SortByDown01Icon}
            strokeWidth={2}
            className="size-3.5"
          />
        ) : null}
      </button>
    </TableHead>
  )
}

