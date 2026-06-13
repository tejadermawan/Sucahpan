import { createFileRoute, Navigate } from "@tanstack/react-router"

export const Route = createFileRoute("/store/draft")({
  component: () => <Navigate to="/store" />,
})
