import { createFileRoute, Navigate, useParams } from "@tanstack/react-router"

export const Route = createFileRoute("/store/receive/$orderId")({
  component: ReceiveForward,
})

function ReceiveForward() {
  const { orderId } = useParams({ from: "/store/receive/$orderId" })
  return <Navigate to="/po/$poId" params={{ poId: orderId }} />
}
