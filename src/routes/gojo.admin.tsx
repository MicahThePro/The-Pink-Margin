import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin-page";

export const Route = createFileRoute("/gojo/admin")({
  head: () => ({
    meta: [{ title: "All the notes · Gojo notes" }],
  }),
  component: GojoAdmin,
});

function GojoAdmin() {
  return <AdminPage character="gojo" />;
}
