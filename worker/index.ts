import { drawFreshPiece } from "../src/server/fanart.server";
import { proxyImage } from "../src/server/image-proxy";

const PAGES_ORIGIN = "https://micahthepro.github.io";
const SOURCES = new Set(["Danbooru", "Safebooru"]);

interface RejectedKv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

interface Env {
  REJECTED: RejectedKv;
}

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
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  });
}

function pieceKey(sourceName: string, postId: number): string {
  return `${sourceName}:${postId}`;
}

function readId(sourceName: unknown, postId: unknown): string | null {
  if (typeof sourceName !== "string" || !SOURCES.has(sourceName)) return null;
  if (typeof postId !== "number" || !Number.isInteger(postId) || postId < 1 || postId > 2_000_000_000) {
    return null;
  }
  return pieceKey(sourceName, postId);
}

async function rejectedIds(kv: RejectedKv): Promise<Set<string>> {
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await kv.list({ prefix: "no:", cursor });
    for (const key of page.keys) ids.add(key.name.slice(3));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return ids;
}

async function rememberNo(request: Request, kv: RejectedKv): Promise<Response> {
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 200) return Response.json({ error: "empty" }, { status: 400 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "empty" }, { status: 400 });
  const record = body as { sourceName?: unknown; postId?: unknown };
  const id = readId(record.sourceName, record.postId);
  if (!id) return Response.json({ error: "empty" }, { status: 400 });
  await kv.put(`no:${id}`, "1");
  return new Response(null, { status: 204 });
}

async function hidden(url: URL, kv: RejectedKv): Promise<Response> {
  const postId = Number(url.searchParams.get("postId"));
  const id = readId(url.searchParams.get("sourceName"), postId);
  if (!id) return Response.json({ hidden: false });
  const value = await kv.get(`no:${id}`);
  return Response.json({ hidden: value !== null });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return preflight();

    try {
      if (url.pathname === "/api/reject" && request.method === "POST") {
        return withCors(await rememberNo(request, env.REJECTED), request);
      }
      if (url.pathname === "/api/reject" && request.method === "GET") {
        return withCors(await hidden(url, env.REJECTED), request);
      }
      if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
      if (url.pathname === "/api/piece") {
        const blocked = await rejectedIds(env.REJECTED);
        const piece = await drawFreshPiece((item) => blocked.has(pieceKey(item.sourceName, item.postId)));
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
      const message = error instanceof Error && error.message ? error.message : "empty";
      console.log(JSON.stringify({ level: "error", path: url.pathname, message }));
      return withCors(Response.json({ error: message }, { status: 502 }), request);
    }
  },
};
