import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  StoreLocation01Icon,
  PackageIcon,
  Tag01Icon,
} from "@hugeicons/core-free-icons"

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { useDevtools } from "@/components/devtools-context"
import { useMockStore } from "@/mocks/state"

export function CommandPalette() {
  const open = useDevtools().commandOpen
  const setOpen = useDevtools().setCommandOpen
  const navigate = useNavigate()

  const suppliers = useMockStore((s) => s.suppliers)
  const pos = useMockStore((s) => s.pos)
  const skus = useMockStore((s) => s.skus)

  const recentPOs = React.useMemo(() => pos.slice(0, 25), [pos])

  function go(to: string, params?: Record<string, string>) {
    setOpen(false)
    navigate({ to, params } as never)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Jump to anything"
      description="Search suppliers, purchase orders, and catalog items by name or code."
    >
      <CommandInput placeholder="Search suppliers, POs, SKUs" />
      <CommandList>
        <CommandEmpty>No results. Try a different term.</CommandEmpty>

        <CommandGroup heading="Suppliers">
          {suppliers.slice(0, 8).map((supplier) => (
            <CommandItem
              key={supplier.id}
              value={`supplier ${supplier.name} ${supplier.code}`}
              onSelect={() => go("/stores")}
            >
              <HugeiconsIcon
                icon={StoreLocation01Icon}
                strokeWidth={2}
              />
              <span className="truncate">{supplier.name}</span>
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                {supplier.code}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Purchase orders">
          {recentPOs.map((po) => (
            <CommandItem
              key={po.id}
              value={`po ${po.id} ${po.status}`}
              onSelect={() => go(`/po/${po.id}`)}
            >
              <HugeiconsIcon icon={PackageIcon} strokeWidth={2} />
              <span className="truncate">{po.id}</span>
              <span className="ml-auto text-xs text-muted-foreground capitalize">
                {po.status.replace(/_/g, " ")}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Catalog">
          {skus.slice(0, 8).map((sku) => (
            <CommandItem
              key={sku.id}
              value={`sku ${sku.name} ${sku.code}`}
              onSelect={() => go("/catalog")}
            >
              <HugeiconsIcon icon={Tag01Icon} strokeWidth={2} />
              <span className="truncate">{sku.name}</span>
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                {sku.code}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
