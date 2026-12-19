import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/admin-page";

export const Route = createFileRoute("/natsuki/admin")({
  head: () => ({
    meta: [{ title: "All the notes · Fanart notes" }],
  }),
  component: NatsukiAdmin,
});

function NatsukiAdmin() {
  return <AdminPage character="natsuki" />;
}
