import { drawFreshPiece } from "../src/server/fanart.server";
import { proxyImage } from "../src/server/image-proxy";

const PAGES_ORIGIN = "https://micahthepro.github.io";

function withCors(response: Response, request: Request): Response {
  const origin = request.headers.get("Origin");
  const headers = new Headers(response.headers);
  if (origin === PAGES_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Vary", "Origin");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function preflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": PAGES_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return preflight();
    if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });

    try {
      if (url.pathname === "/api/piece") {
        const piece = await drawFreshPiece();
        return withCors(Response.json(piece), request);
      }
      if (url.pathname === "/api/image") {
        return withCors(await proxyImage(url.searchParams.get("src")), request);
      }
      if (url.pathname === "/") {
        return new Response("Pink Margin API", {
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }
      return new Response("Not found", { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "The art index didn't answer. Try again.";
      console.log(JSON.stringify({ level: "error", path: url.pathname, message }));
      return withCors(Response.json({ error: message }, { status: 502 }), request);
    }
  },
};
