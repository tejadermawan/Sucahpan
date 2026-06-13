import { useNavigate } from "@tanstack/react-router"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useMockStore } from "@/mocks/state"
import type { Role } from "@/mocks/types"

const ROLES: { id: Role; persona: string; title: string; home: string }[] = [
  {
    id: "procurement-manager",
    persona: "Budi",
    title: "Procurement Manager, HQ Jakarta",
    home: "/",
  },
  {
    id: "procurement-supervisor",
    persona: "Sari",
    title: "Senior Procurement Approver",
    home: "/supervisor",
  },
  {
    id: "vp-operations",
    persona: "Pak Hadi",
    title: "VP Operations",
    home: "/exec",
  },
  {
    id: "finance-approver",
    persona: "Arif",
    title: "Finance Approver",
    home: "/store",
  },
  {
    id: "supplier-contact",
    persona: "Lia (Unilever)",
    title: "Supplier Contact",
    home: "/driver",
  },
]

export function RoleSwitcher() {
  const role = useMockStore((s) => s.currentRole)
  const setRole = useMockStore((s) => s.setCurrentRole)
  const navigate = useNavigate()
  const current = ROLES.find((r) => r.id === role) ?? ROLES[0]

  return (
    <Select
      value={role}
      onValueChange={(value) => {
        if (!value) return
        setRole(value as Role)
        const next = ROLES.find((r) => r.id === value)
        if (next) navigate({ to: next.home })
      }}
    >
      <SelectTrigger size="sm" aria-label="Switch persona" className="min-w-56">
        <SelectValue>
          <span className="font-medium">{current.persona}</span>
          <span className="text-muted-foreground">, {current.title}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => (
          <SelectItem key={r.id} value={r.id}>
            <span className="font-medium">{r.persona}</span>
            <span className="text-muted-foreground">, {r.title}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
