import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { toast } from "sonner"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useMockStore } from "@/mocks/state"

export const Route = createFileRoute("/store/login")({
  component: FinanceLogin,
})

function FinanceLogin() {
  const navigate = useNavigate()
  const setRole = useMockStore((s) => s.setCurrentRole)
  const users = useMockStore((s) => s.users)

  const me = users.find((u) => u.role === "finance-approver")
  const [email, setEmail] = React.useState(me?.email ?? "")
  const [pin, setPin] = React.useState("")

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading">Finance Approver sign in</CardTitle>
        <CardDescription>
          Demo sign in. Use the prefilled credentials, no PIN is enforced.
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
            setRole("finance-approver")
            toast.success("Signed in as Finance Approver")
            navigate({ to: "/store" })
          }}
        >
          Sign in
        </Button>
      </CardContent>
    </Card>
  )
}
