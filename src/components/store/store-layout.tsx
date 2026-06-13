import * as React from "react"
import { Link, useLocation } from "@tanstack/react-router"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkBadge01Icon,
  Calendar03Icon,
  Building03Icon,
} from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"
import { useMockStore } from "@/mocks/state"
import type { User } from "@/mocks/types"

export function StoreLayout({ children }: { children: React.ReactNode }) {
  const users = useMockStore((s) => s.users)
  const location = useLocation()

  const persona: User | undefined = users.find(
    (u) => u.role === "finance-approver",
  )
  const onLogin = location.pathname.startsWith("/store/login")

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] w-full justify-center bg-muted/40 p-4 sm:p-6">
      <div
        className={cn(
          "relative w-full max-w-4xl rounded-3xl border border-border bg-background shadow-xl ring-1 ring-foreground/5",
        )}
      >
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
              <HugeiconsIcon icon={Building03Icon} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                Finance Approver
              </p>
              <p className="truncate font-heading text-sm font-medium">
                {persona?.name ?? "Sign in"}
              </p>
              {persona ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {persona.email}
                </p>
              ) : null}
            </div>
          </div>
          {!onLogin ? <TopTabs /> : null}
        </div>
        <div className="px-5 py-6">{children}</div>
      </div>
    </div>
  )
}

function TopTabs() {
  const location = useLocation()
  const items = [
    {
      to: "/store",
      label: "Queue",
      icon: CheckmarkBadge01Icon,
      match: (p: string) => p === "/store" || p === "/store/",
    },
    {
      to: "/store/history",
      label: "History",
      icon: Calendar03Icon,
      match: (p: string) => p.startsWith("/store/history"),
    },
  ] as const

  return (
    <nav className="flex gap-1" aria-label="Finance navigation">
      {items.map((item) => {
        const active = item.match(location.pathname)
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <HugeiconsIcon icon={item.icon} strokeWidth={2} className="size-3.5" />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
