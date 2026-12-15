import { createFileRoute } from "@tanstack/react-router";

const ALLOWED = [
  /^https:\/\/cdn\.donmai\.us\/(?:original|sample|180x180)\/[a-f0-9]{2}\/[a-f0-9]{2}\/[a-z0-9._-]+$/i,
  /^https:\/\/safebooru\.org\/(?:images|samples|thumbnails)\/\d+\/[a-z0-9._-]+$/i,
];

const MAX_BYTES = 8_000_000;

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const src = new URL(request.url).searchParams.get("src");
        if (!src || !ALLOWED.some((pattern) => pattern.test(src))) {
          return new Response("Bad image", { status: 400 });
        }
        let upstream: Response;
        try {
          upstream = await fetch(src, {
            headers: {
              "User-Agent": "PinkMargin/1.0 (general-rated fanart critique)",
              Accept: "image/avif,image/webp,image/*,*/*",
            },
            redirect: "manual",
            signal: AbortSignal.timeout(8000),
          });
        } catch {
          return new Response("Image unavailable", { status: 502 });
        }
        if (!upstream.ok || !upstream.body) {
          return new Response("Image unavailable", { status: 502 });
        }
        const type = upstream.headers.get("content-type") ?? "";
        if (!type.startsWith("image/")) {
          return new Response("Not an image", { status: 502 });
        }
        const length = Number(upstream.headers.get("content-length") ?? 0);
        if (length > MAX_BYTES) return new Response("Too large", { status: 502 });
        const bytes = await upstream.arrayBuffer();
        if (bytes.byteLength > MAX_BYTES) return new Response("Too large", { status: 502 });
        return new Response(bytes, {
          headers: {
            "Content-Type": type,
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
