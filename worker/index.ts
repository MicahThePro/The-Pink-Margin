import { parseCharacter, type CharacterId } from "../src/lib/character";
import { drawFreshPiece } from "../src/server/fanart.server";
import { proxyImage } from "../src/server/image-proxy";
import { movePicture, readMove } from "./admin-move";
import { addCatalogId, catalogIds, removeCatalogId } from "./catalog";
import { heldPieceIds, heldReviewIds, holdPicture, releasePicture } from "./held";

const PAGES_ORIGIN = "https://micahthepro.github.io";
const SOURCES = new Set(["Danbooru", "Safebooru"]);

interface RejectedKv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

interface Env {
  REJECTED: RejectedKv;
  REVIEWS: RejectedKv;
  ADMIN_PASSWORD?: string;
}

const REFUSAL = "That isn't the password.";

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

function markPrefix(kind: "no" | "bad" | "back" | "okay", character: CharacterId): string {
  return character === "gojo" ? `gojo:${kind}:` : `${kind}:`;
}

function markKey(kind: "no" | "bad" | "back" | "okay", character: CharacterId, id: string): string {
  return `${markPrefix(kind, character)}${id}`;
}

function characterFrom(value: unknown): CharacterId {
  return parseCharacter(value);
}

function markCatalog(kind: "no" | "bad" | "back" | "okay", character: CharacterId): string {
  return `catalog:${kind}:${character}`;
}

async function rejectedIds(kv: RejectedKv, character: CharacterId): Promise<Set<string>> {
  return new Set(await catalogIds(kv, markCatalog("no", character), markPrefix("no", character)));
}

async function rememberNo(request: Request, kv: RejectedKv): Promise<Response> {
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 2000) return Response.json({ error: "empty" }, { status: 400 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "empty" }, { status: 400 });
  const record = body as {
    sourceName?: unknown;
    postId?: unknown;
    imageUrl?: unknown;
    artist?: unknown;
    character?: unknown;
  };
  const id = readId(record.sourceName, record.postId);
  if (!id) return Response.json({ error: "empty" }, { status: 400 });
  const character = characterFrom(record.character);
  await kv.delete(markKey("back", character, id));
  await kv.put(
    markKey("no", character, id),
    JSON.stringify({
      imageUrl: pictureUrl(record.imageUrl),
      artist: text(record.artist, 200),
    }),
  );
  await removeCatalogId(kv, markCatalog("back", character), id);
  await addCatalogId(kv, markCatalog("no", character), id);
  return new Response(null, { status: 204 });
}

async function rememberBad(request: Request, kv: RejectedKv): Promise<Response> {
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 2000) return Response.json({ error: "empty" }, { status: 400 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "empty" }, { status: 400 });
  const record = body as {
    sourceName?: unknown;
    postId?: unknown;
    imageUrl?: unknown;
    artist?: unknown;
    character?: unknown;
  };
  const id = readId(record.sourceName, record.postId);
  if (!id) return Response.json({ error: "empty" }, { status: 400 });
  const character = characterFrom(record.character);
  await kv.delete(markKey("okay", character, id));
  await kv.put(
    markKey("bad", character, id),
    JSON.stringify({
      imageUrl: pictureUrl(record.imageUrl),
      artist: text(record.artist, 200),
    }),
  );
  await removeCatalogId(kv, markCatalog("okay", character), id);
  await addCatalogId(kv, markCatalog("bad", character), id);
  return new Response(null, { status: 204 });
}

type StoredReview = {
  id: string;
  postId: number;
  imageUrl: string;
  artist: string;
  boardUrl: string;
  sourceName: string;
  score: number | null;
  like: string;
  dislike: string;
  savedAt: number;
  character: CharacterId;
};

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > max) return null;
  return trimmed;
}

function pictureUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  if (value.startsWith("https://cdn.donmai.us/") || value.startsWith("https://safebooru.org/")) return value;
  return null;
}

function boardUrl(value: unknown, sourceName: string, postId: number): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  const expected =
    sourceName === "Danbooru"
      ? `https://danbooru.donmai.us/posts/${postId}`
      : `https://safebooru.org/index.php?page=post&s=view&id=${postId}`;
  return value === expected ? value : null;
}

function storedReview(body: unknown): StoredReview | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.id !== "string" || !/^[A-Za-z0-9-]{8,80}$/.test(record.id)) return null;
  const sourceName = typeof record.sourceName === "string" && SOURCES.has(record.sourceName) ? record.sourceName : null;
  if (!sourceName) return null;
  if (typeof record.postId !== "number" || !Number.isInteger(record.postId) || record.postId < 1 || record.postId > 2_000_000_000) {
    return null;
  }
  const imageUrl = pictureUrl(record.imageUrl);
  const page = boardUrl(record.boardUrl, sourceName, record.postId);
  const artist = text(record.artist, 200);
  const like = text(record.like, 400);
  const dislike = text(record.dislike, 400);
  if (!imageUrl || !page || !artist || !like || !dislike) return null;
  const score =
    record.score === null
      ? null
      : typeof record.score === "number" && Number.isInteger(record.score) && record.score >= 1 && record.score <= 10
        ? record.score
        : undefined;
  if (score === undefined) return null;
  if (typeof record.savedAt !== "number" || !Number.isInteger(record.savedAt)) return null;
  if (record.savedAt < Date.parse("2020-01-01T00:00:00Z") || record.savedAt > Date.now() + 86_400_000) return null;
  return {
    id: record.id,
    postId: record.postId,
    imageUrl,
    artist,
    boardUrl: page,
    sourceName,
    score,
    like,
    dislike,
    savedAt: record.savedAt,
    character: characterFrom(record.character),
  };
}

function sameSecret(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  const len = Math.max(a.length, b.length, 1);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

function refuse(): Response {
  return Response.json({ error: REFUSAL }, { status: 401 });
}

async function rememberReview(request: Request, kv: RejectedKv): Promise<Response> {
  let body: unknown;
  try {
    const textBody = await request.text();
    if (textBody.length > 4000) return Response.json({ error: "empty" }, { status: 400 });
    body = JSON.parse(textBody);
  } catch {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  const review = storedReview(body);
  if (!review) return Response.json({ error: "empty" }, { status: 400 });
  if (await kv.get(`gone:${review.id}`)) return new Response(null, { status: 204 });
  const held = await heldReviewIds(kv, review.sourceName, review.postId, review.character);
  for (const id of held) {
    if (id !== review.id && (await kv.get(`review:${id}`))) return new Response(null, { status: 204 });
  }
  await kv.put(`review:${review.id}`, JSON.stringify(review));
  await addCatalogId(kv, "catalog:reviews", review.id);
  await holdPicture(kv, review.sourceName, review.postId, review.id, review.character);
  return new Response(null, { status: 204 });
}

async function storedReviews(kv: RejectedKv): Promise<StoredReview[]> {
  const ids = await catalogIds(kv, "catalog:reviews", "review:");
  const names = ids.map((id) => `review:${id}`);
  const reviews: StoredReview[] = [];
  for (let index = 0; index < names.length; index += 20) {
    const values = await Promise.all(names.slice(index, index + 20).map((name) => kv.get(name)));
    for (const value of values) {
      if (!value) continue;
      try {
        const review = storedReview(JSON.parse(value));
        if (review) reviews.push(review);
      } catch {
        // Skip a broken row. The rest of the list still shows.
      }
    }
  }
  reviews.sort((a, b) => b.savedAt - a.savedAt);
  return reviews;
}

type HiddenPiece = {
  sourceName: string;
  postId: number;
  imageUrl: string | null;
  artist: string | null;
  character: CharacterId;
};

function pieceFromId(id: string): { sourceName: string; postId: number } | null {
  const split = id.indexOf(":");
  if (split < 1) return null;
  const sourceName = id.slice(0, split);
  const postId = Number(id.slice(split + 1));
  if (!readId(sourceName, postId)) return null;
  return { sourceName, postId };
}

async function hiddenPieces(kv: RejectedKv, kind: "no" | "bad", character: CharacterId): Promise<HiddenPiece[]> {
  const prefix = markPrefix(kind, character);
  const ids = await catalogIds(kv, markCatalog(kind, character), prefix);
  const rows: HiddenPiece[] = [];
  for (const id of ids) {
    const piece = pieceFromId(id);
    if (!piece) continue;
    const value = await kv.get(`${prefix}${id}`);
    if (!value) continue;
    let imageUrl: string | null = null;
    let artist: string | null = null;
    if (value !== "1") {
      try {
        const parsed = JSON.parse(value) as { imageUrl?: unknown; artist?: unknown };
        imageUrl = pictureUrl(parsed.imageUrl);
        artist = text(parsed.artist, 200);
      } catch {
        imageUrl = null;
      }
    }
    rows.push({ ...piece, imageUrl, artist, character });
  }
  rows.sort((a, b) => a.sourceName.localeCompare(b.sourceName) || a.postId - b.postId);
  return rows;
}

async function authed(
  request: Request,
  env: Env,
  max: number,
): Promise<{ body: Record<string, unknown> } | Response> {
  let record: Record<string, unknown>;
  try {
    const textBody = await request.text();
    if (textBody.length > max) return refuse();
    const body = JSON.parse(textBody) as unknown;
    if (!body || typeof body !== "object") return refuse();
    record = body as Record<string, unknown>;
  } catch {
    return refuse();
  }
  if (typeof record.password !== "string" || record.password.length > 100) return refuse();
  if (!env.ADMIN_PASSWORD || !sameSecret(record.password, env.ADMIN_PASSWORD)) return refuse();
  return { body: record };
}

async function openNotes(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 200);
  if (gate instanceof Response) return gate;
  const hidden = [
    ...(await hiddenPieces(env.REJECTED, "no", "natsuki")),
    ...(await hiddenPieces(env.REJECTED, "no", "gojo")),
  ];
  const flagged = [
    ...(await hiddenPieces(env.REJECTED, "bad", "natsuki")),
    ...(await hiddenPieces(env.REJECTED, "bad", "gojo")),
  ];
  return Response.json({
    reviews: await storedReviews(env.REVIEWS),
    hidden,
    flagged,
  });
}

async function removeStored(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 400);
  if (gate instanceof Response) return gate;
  const id = gate.body.id;
  if (typeof id !== "string" || !/^[A-Za-z0-9-]{8,80}$/.test(id)) {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  await env.REVIEWS.put(`gone:${id}`, "1");
  await addCatalogId(env.REVIEWS, "catalog:gone", id);
  await removeCatalogId(env.REVIEWS, "catalog:reviews", id);
  const raw = await env.REVIEWS.get(`review:${id}`);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { sourceName?: unknown; postId?: unknown; character?: unknown };
      if (readId(parsed.sourceName, parsed.postId)) {
        await releasePicture(
          env.REVIEWS,
          parsed.sourceName as string,
          parsed.postId as number,
          id,
          characterFrom(parsed.character),
        );
      }
    } catch {
      // The note row is still removed below.
    }
  }
  await env.REVIEWS.delete(`review:${id}`);
  return new Response(null, { status: 204 });
}

async function hideStored(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 400);
  if (gate instanceof Response) return gate;
  const id = gate.body.id;
  if (typeof id !== "string" || !/^[A-Za-z0-9-]{8,80}$/.test(id)) {
    return Response.json({ error: "empty" }, { status: 400 });
  }
  const raw = await env.REVIEWS.get(`review:${id}`);
  if (!raw) return Response.json({ error: "empty" }, { status: 400 });
  let review: StoredReview | null = null;
  try {
    review = storedReview(JSON.parse(raw));
  } catch {
    review = null;
  }
  if (!review) return Response.json({ error: "empty" }, { status: 400 });
  const pieceId = pieceKey(review.sourceName, review.postId);
  await env.REJECTED.delete(markKey("back", review.character, pieceId));
  await env.REJECTED.put(
    markKey("no", review.character, pieceId),
    JSON.stringify({ imageUrl: review.imageUrl, artist: review.artist }),
  );
  await removeCatalogId(env.REJECTED, markCatalog("back", review.character), pieceId);
  await addCatalogId(env.REJECTED, markCatalog("no", review.character), pieceId);
  await env.REVIEWS.put(`gone:${id}`, "1");
  await addCatalogId(env.REVIEWS, "catalog:gone", id);
  await removeCatalogId(env.REVIEWS, "catalog:reviews", id);
  await releasePicture(env.REVIEWS, review.sourceName, review.postId, review.id, review.character);
  await env.REVIEWS.delete(`review:${id}`);
  return new Response(null, { status: 204 });
}

async function restoreFlag(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 400);
  if (gate instanceof Response) return gate;
  const id = readId(gate.body.sourceName, gate.body.postId);
  if (!id) return Response.json({ error: "empty" }, { status: 400 });
  const character = characterFrom(gate.body.character);
  await env.REJECTED.delete(markKey("bad", character, id));
  await env.REJECTED.put(markKey("okay", character, id), "1");
  await removeCatalogId(env.REJECTED, markCatalog("bad", character), id);
  await addCatalogId(env.REJECTED, markCatalog("okay", character), id);
  return new Response(null, { status: 204 });
}

async function moveStored(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 400);
  if (gate instanceof Response) return gate;
  const move = readMove(gate.body);
  if ("error" in move) return Response.json({ error: move.error }, { status: 400 });
  const result = await movePicture(env.REVIEWS, env.REJECTED, move);
  if ("error" in result) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ removed: result.removed });
}

async function restorePiece(request: Request, env: Env): Promise<Response> {
  const gate = await authed(request, env, 400);
  if (gate instanceof Response) return gate;
  const id = readId(gate.body.sourceName, gate.body.postId);
  if (!id) return Response.json({ error: "empty" }, { status: 400 });
  const character = characterFrom(gate.body.character);
  await env.REJECTED.delete(markKey("no", character, id));
  await env.REJECTED.put(markKey("back", character, id), "1");
  await removeCatalogId(env.REJECTED, markCatalog("no", character), id);
  await addCatalogId(env.REJECTED, markCatalog("back", character), id);
  return new Response(null, { status: 204 });
}

async function hidden(url: URL, kv: RejectedKv): Promise<Response> {
  const postId = Number(url.searchParams.get("postId"));
  const id = readId(url.searchParams.get("sourceName"), postId);
  if (!id) return Response.json({ hidden: false });
  const character = characterFrom(url.searchParams.get("character"));
  const [no, bad] = await Promise.all([
    kv.get(markKey("no", character, id)),
    kv.get(markKey("bad", character, id)),
  ]);
  return Response.json({ hidden: no !== null || bad !== null });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return preflight();

    try {
      if (url.pathname === "/api/reject" && request.method === "POST") {
        return withCors(await rememberNo(request, env.REJECTED), request);
      }
      if (url.pathname === "/api/flag" && request.method === "POST") {
        return withCors(await rememberBad(request, env.REJECTED), request);
      }
      if (url.pathname === "/api/reject" && request.method === "GET") {
        return withCors(await hidden(url, env.REJECTED), request);
      }
      if (url.pathname === "/api/review" && request.method === "POST") {
        return withCors(await rememberReview(request, env.REVIEWS), request);
      }
      if (url.pathname === "/api/admin" && request.method === "POST") {
        return withCors(await openNotes(request, env), request);
      }
      if (url.pathname === "/api/admin/delete" && request.method === "POST") {
        return withCors(await removeStored(request, env), request);
      }
      if (url.pathname === "/api/admin/hide" && request.method === "POST") {
        return withCors(await hideStored(request, env), request);
      }
      if (url.pathname === "/api/admin/restore" && request.method === "POST") {
        return withCors(await restorePiece(request, env), request);
      }
      if (url.pathname === "/api/admin/restore-flag" && request.method === "POST") {
        return withCors(await restoreFlag(request, env), request);
      }
      if (url.pathname === "/api/admin/move" && request.method === "POST") {
        return withCors(await moveStored(request, env), request);
      }
      if (request.method !== "GET") return new Response("Method Not Allowed", { status: 405 });
      if (url.pathname === "/api/gone") {
        return withCors(Response.json({ ids: await catalogIds(env.REVIEWS, "catalog:gone", "gone:") }), request);
      }
      if (url.pathname === "/api/restored") {
        const character = characterFrom(url.searchParams.get("character"));
        return withCors(Response.json({ ids: await catalogIds(env.REJECTED, markCatalog("back", character), markPrefix("back", character)) }), request);
      }
      if (url.pathname === "/api/okay") {
        const character = characterFrom(url.searchParams.get("character"));
        return withCors(Response.json({ ids: await catalogIds(env.REJECTED, markCatalog("okay", character), markPrefix("okay", character)) }), request);
      }
      if (url.pathname === "/api/piece") {
        const character = characterFrom(url.searchParams.get("character"));
        const blocked = new Set<string>([
          ...(await rejectedIds(env.REJECTED, character)),
          ...(await catalogIds(env.REJECTED, markCatalog("bad", character), markPrefix("bad", character))),
          ...(await heldPieceIds(env.REVIEWS, character)),
        ]);
        const piece = await drawFreshPiece((item) => blocked.has(pieceKey(item.sourceName, item.postId)), character);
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
