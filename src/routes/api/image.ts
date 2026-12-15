import { createFileRoute } from "@tanstack/react-router";
import { proxyImage } from "@/server/image-proxy";

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const src = new URL(request.url).searchParams.get("src");
        return proxyImage(src);
      },
    },
  },
});
