import { createFileRoute, Link } from "@tanstack/react-router"

import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useMockStore } from "@/mocks/state"
import { POStatusBadge } from "@/components/dc/status-badge"
import {
  formatCompactIDR,
  formatRelative,
} from "@/components/dc/format"
import { EmptyState } from "@/components/dc/empty-state"

export const Route = createFileRoute("/store/history")({
  component: FinanceHistory,
})

function FinanceHistory() {
  const pos = useMockStore((s) => s.pos)
  const users = useMockStore((s) => s.users)
  const suppliers = useMockStore((s) => s.suppliers)

  const me = users.find((u) => u.role === "finance-approver")
  const meId = me?.id ?? "user-finance-arif"

  const myHistory = pos.filter((p) =>
    p.approval_chain.some(
      (s) =>
        (s.status === "approved" || s.status === "rejected") &&
        s.approver_user_id === meId,
    ),
  )

  return (
    <div className="grid gap-4">
      <header>
        <h2 className="font-heading text-xl font-semibold">Approval history</h2>
        <p className="text-sm text-muted-foreground">
          POs you have approved or rejected. Audit your sign-offs and check the
          supplier the PO went to.
        </p>
      </header>

      {myHistory.length === 0 ? (
        <EmptyState
          title="No approvals yet"
          description="Once you act on a PO, it shows up here."
        />
      ) : (
        <Card className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Acted</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {myHistory.map((po) => {
                const supplier = suppliers.find((s) => s.id === po.supplier_id)
                const myStep = po.approval_chain.find(
                  (s) => s.approver_user_id === meId,
                )
                return (
                  <TableRow key={po.id}>
                    <TableCell>
                      <Link
                        to="/po/$poId" params={{ poId: po.id }}
                        className="font-medium hover:underline"
                      >
                        {po.id}
                      </Link>
                    </TableCell>
                    <TableCell>{supplier?.name}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatCompactIDR(po.total_value_idr)}
                    </TableCell>
                    <TableCell>
                      <POStatusBadge status={po.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatRelative(myStep?.acted_at ?? undefined)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <CardContent className="border-t border-border py-3 text-xs text-muted-foreground">
            {myHistory.length} decisions on file
          </CardContent>
        </Card>
      )}
    </div>
  )
}
