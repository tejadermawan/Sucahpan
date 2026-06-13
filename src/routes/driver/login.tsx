import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useMockStore } from "@/mocks/state"

export const Route = createFileRoute("/driver/login")({ component: SupplierLogin })

function SupplierLogin() {
  const navigate = useNavigate()
  const setRole = useMockStore((s) => s.setCurrentRole)
  const users = useMockStore((s) => s.users)

  const supplierUser = users.find((u) => u.role === "supplier-contact")
  const [email, setEmail] = React.useState(supplierUser?.email ?? "")
  const [pin, setPin] = React.useState("")

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading">Supplier sign in</CardTitle>
          <CardDescription>
            Demo sign in for supplier contacts. Use the prefilled credentials,
            no PIN is enforced in this mockup.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <div className="grid gap-1">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="pin">PIN</Label>
            <Input
              id="pin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Any value works in demo"
            />
          </div>
          <Button
            onClick={() => {
              setRole("supplier-contact")
              toast.success("Signed in as supplier contact")
              navigate({ to: "/driver" })
            }}
          >
            Sign in
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
