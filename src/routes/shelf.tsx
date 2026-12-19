import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/shelf")({
  component: OldShelf,
});

function OldShelf() {
  return <Navigate to="/" />;
}
