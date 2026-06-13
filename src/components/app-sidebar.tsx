import { Link, useRouterState } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import type { IconSvgElement } from "@hugeicons/react"
import {
  Sun03Icon,
  CheckListIcon,
  PackageIcon,
  DeliveryTruck02Icon,
  StoreLocation01Icon,
  Tag01Icon,
  InvoiceIcon,
  ChartIcon,
  Home01Icon,
  Calendar03Icon,
  AnalyticsUpIcon,
  CheckmarkBadge01Icon,
  Alert02Icon,
  ContractsIcon,
  ShoppingCart01Icon,
} from "@hugeicons/core-free-icons"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useMockStore } from "@/mocks/state"
import type { Role } from "@/mocks/types"

type NavItem = {
  label: string
  to: string
  icon: IconSvgElement
}

type NavGroup = {
  label: string
  items: NavItem[]
}

const PROCUREMENT_GROUPS: NavGroup[] = [
  {
    label: "Procurement Operations",
    items: [
      { label: "Today", to: "/", icon: Sun03Icon },
      { label: "Suggested POs", to: "/suggested-orders", icon: CheckListIcon },
      { label: "PO Approvals", to: "/dispatch", icon: CheckmarkBadge01Icon },
      { label: "Active POs", to: "/in-transit", icon: PackageIcon },
    ],
  },
  {
    label: "Supplier Network",
    items: [
      { label: "Suppliers", to: "/stores", icon: StoreLocation01Icon },
      { label: "Catalog", to: "/catalog", icon: Tag01Icon },
      { label: "Contracts", to: "/contracts", icon: ContractsIcon },
    ],
  },
  {
    label: "Analytics",
    items: [
      { label: "Lead-time Forecasting", to: "/reconciliation", icon: AnalyticsUpIcon },
      { label: "Procurement Reports", to: "/exec", icon: ChartIcon },
    ],
  },
]

const SUPPLIER_GROUPS: NavGroup[] = [
  {
    label: "Supplier Portal",
    items: [
      { label: "Inbox", to: "/driver", icon: Home01Icon },
      { label: "Active POs", to: "/driver", icon: ShoppingCart01Icon },
    ],
  },
]

const FINANCE_GROUPS: NavGroup[] = [
  {
    label: "Finance Approver",
    items: [
      { label: "Approval Queue", to: "/store", icon: CheckmarkBadge01Icon },
      { label: "History", to: "/store/history", icon: Calendar03Icon },
    ],
  },
]

const SUPERVISOR_GROUPS: NavGroup[] = [
  {
    label: "Senior Procurement",
    items: [
      { label: "Cluster health", to: "/supervisor", icon: AnalyticsUpIcon },
      { label: "Exceptions", to: "/supervisor", icon: Alert02Icon },
    ],
  },
]

const EXEC_GROUPS: NavGroup[] = [
  {
    label: "VP Operations",
    items: [{ label: "Overview", to: "/exec", icon: ChartIcon }],
  },
]

const GROUPS: Record<Role, NavGroup[]> = {
  "procurement-manager": PROCUREMENT_GROUPS,
  "supplier-contact": SUPPLIER_GROUPS,
  "finance-approver": FINANCE_GROUPS,
  "procurement-supervisor": SUPERVISOR_GROUPS,
  "vp-operations": EXEC_GROUPS,
}

export function AppSidebar() {
  const role = useMockStore((s) => s.currentRole)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const groups = GROUPS[role]

  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div
            aria-hidden
            className="flex size-7 items-center justify-center rounded-lg bg-foreground text-background"
          >
            <span className="font-heading text-[9px] font-semibold tracking-tight">
              SCH
            </span>
          </div>
          <div className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="font-heading text-sm font-semibold tracking-tight">
              Sucahpan
            </span>
            <span className="text-[11px] text-muted-foreground">
              Supplier Cahaya Harapan
            </span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive =
                    item.to === "/"
                      ? pathname === "/"
                      : pathname === item.to ||
                        pathname.startsWith(`${item.to}/`)
                  return (
                    <SidebarMenuItem key={item.to + item.label}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.label}
                        render={
                          <Link to={item.to}>
                            <HugeiconsIcon icon={item.icon} strokeWidth={2} />
                            <span>{item.label}</span>
                          </Link>
                        }
                      />
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <div className="px-2 pb-1 text-[11px] text-muted-foreground group-data-[collapsible=icon]:hidden">
          Demo build, June 2026
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
