import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  SearchIcon,
  CheckmarkCircle02Icon,
  Alert02Icon,
} from "@hugeicons/core-free-icons"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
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
import { useMockStore } from "@/mocks/state"
import type { Contract } from "@/mocks/types"
import { formatCompactIDR, formatShortDate } from "@/components/dc/format"

export const Route = createFileRoute("/contracts")({ component: ContractsPage })

function ContractsPage() {
  const contracts = useMockStore((s) => s.contracts)
  const suppliers = useMockStore((s) => s.suppliers)

  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | Contract["status"]>("all")

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return contracts.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false
      if (q) {
        const supplier = suppliers.find((s) => s.id === c.supplier_id)
        if (
          !c.contract_no.toLowerCase().includes(q) &&
          !(supplier?.name.toLowerCase() ?? "").includes(q)
        )
          return false
      }
      return true
    })
  }, [contracts, suppliers, statusFilter, search])

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Contracts
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Active and expiring supplier contracts. Contract terms govern
          payment, incoterms, and pricing for POs raised against the supplier.
        </p>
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
            placeholder="Search contract or supplier"
            className="w-72 pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as "all" | Contract["status"])}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="expiring">Expiring</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Contract</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Payment terms</TableHead>
              <TableHead>Incoterms</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((c) => {
              const supplier = suppliers.find((s) => s.id === c.supplier_id)
              return (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="font-medium">{c.contract_no}</div>
                    {c.notes ? (
                      <div className="text-xs italic text-muted-foreground">
                        {c.notes}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>{supplier?.name ?? c.supplier_id}</TableCell>
                  <TableCell className="text-sm">
                    {formatShortDate(c.start_date)} – {formatShortDate(c.end_date)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatCompactIDR(c.total_value_idr)}
                  </TableCell>
                  <TableCell className="text-sm">{c.payment_terms}</TableCell>
                  <TableCell className="text-sm">{c.incoterms}</TableCell>
                  <TableCell>
                    <ContractStatus status={c.status} />
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
          {filtered.length} contracts in view
        </CardContent>
      </Card>
    </div>
  )
}

function ContractStatus({ status }: { status: Contract["status"] }) {
  if (status === "active") {
    return (
      <Badge
        variant="ghost"
        className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      >
        <HugeiconsIcon
          icon={CheckmarkCircle02Icon}
          strokeWidth={2}
          className="size-3"
        />
        Active
      </Badge>
    )
  }
  if (status === "expiring") {
    return (
      <Badge
        variant="ghost"
        className="bg-amber-500/15 text-amber-800 dark:text-amber-200"
      >
        <HugeiconsIcon
          icon={Alert02Icon}
          strokeWidth={2}
          className="size-3"
        />
        Expiring
      </Badge>
    )
  }
  return (
    <Badge variant="ghost" className="bg-muted text-muted-foreground">
      Expired
    </Badge>
  )
}
