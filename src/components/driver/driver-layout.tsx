import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Building03Icon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { useMockStore } from "@/mocks/state"
import type { User } from "@/mocks/types"

export function useDefaultSupplierUser(): User | undefined {
  const users = useMockStore((s) => s.users)
  return users.find((u) => u.role === "supplier-contact")
}

export function DriverLayout({ children }: { children: React.ReactNode }) {
  const supplierUser = useDefaultSupplierUser()
  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)

  const supplier = supplierUser
    ? suppliers.find((s) => s.id === supplierUser.supplier_id)
    : undefined
  const myPOs = supplier
    ? pos.filter(
        (p) =>
          p.supplier_id === supplier.id &&
          (p.status === "sent" ||
            p.status === "acknowledged" ||
            p.status === "shipped" ||
            p.status === "partially_fulfilled"),
      )
    : []

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] w-full items-start justify-center bg-muted/40 p-4 sm:p-6">
      <div
        className={cn(
          "relative w-full max-w-3xl rounded-3xl border border-border bg-background shadow-xl ring-1 ring-foreground/5",
        )}
      >
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
              <HugeiconsIcon icon={Building03Icon} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Supplier portal
              </p>
              <p className="truncate font-heading text-sm font-medium">
                {supplier?.name ?? "Sign in to begin"}
              </p>
              {supplierUser ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {supplierUser.name} · {supplier?.payment_terms}
                </p>
              ) : null}
            </div>
          </div>
          {myPOs.length > 0 ? (
            <div className="text-right">
              <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Active POs
              </p>
              <p className="font-heading text-sm font-semibold tabular-nums">
                {myPOs.length}
              </p>
            </div>
          ) : null}
        </div>

        <div className="px-5 py-6">{children}</div>
      </div>
    </div>
  )
}
