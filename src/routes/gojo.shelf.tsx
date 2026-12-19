import { createFileRoute } from "@tanstack/react-router";
import { ShelfPage } from "@/components/shelf-page";

export const Route = createFileRoute("/gojo/shelf")({
  head: () => ({
    meta: [{ title: "Shelf · Fanart notes" }],
  }),
  component: GojoShelf,
});

function GojoShelf() {
  return <ShelfPage character="gojo" />;
}
