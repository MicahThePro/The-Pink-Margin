import { createFileRoute } from "@tanstack/react-router";
import { ShelfPage } from "@/components/shelf-page";

export const Route = createFileRoute("/natsuki/shelf")({
  head: () => ({
    meta: [{ title: "Shelf · Natsuki notes" }],
  }),
  component: NatsukiShelf,
});

function NatsukiShelf() {
  return <ShelfPage character="natsuki" />;
}
