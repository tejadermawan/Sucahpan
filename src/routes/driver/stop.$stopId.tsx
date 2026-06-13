import { createFileRoute, Navigate, useParams } from "@tanstack/react-router"

export const Route = createFileRoute("/driver/stop/$stopId")({
  component: SupplierPOForward,
})

// Legacy path. Forward to the new PO detail page.
function SupplierPOForward() {
  const { stopId } = useParams({ from: "/driver/stop/$stopId" })
  return <Navigate to="/po/$poId" params={{ poId: stopId }} />
}
