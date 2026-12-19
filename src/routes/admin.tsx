import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/admin")({
  component: OldAdmin,
});

function OldAdmin() {
  return <Navigate to="/" />;
}
