import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin-page";

export const Route = createFileRoute("/natsuki/admin")({
  head: () => ({
    meta: [{ title: "All the notes · Natsuki notes" }],
  }),
  component: NatsukiAdmin,
});

function NatsukiAdmin() {
  return <AdminPage character="natsuki" />;
}
