import { isCharacter, type CharacterId } from "../src/lib/character.ts";
import { addCatalogId, catalogIds, removeCatalogId } from "./catalog.ts";
import { releasePicture, type Kv } from "./held.ts";

const SOURCES = new Set(["Danbooru", "Safebooru"]);

export type MoveFrom = "rated" | "no" | "bad";
export type MoveTo = "no" | "bad" | "feed" | "delete";

export type MoveRequest = {
  character: CharacterId;
  from: MoveFrom;
  to: MoveTo;
  id: string | null;
  sourceName: string | null;
  postId: number | null;
};

type ReviewRow = {
  id: string;
  sourceName: string;
  postId: number;
  imageUrl: string | null;
  artist: string | null;
  character: CharacterId;
};

function markPrefix(kind: "no" | "bad" | "back" | "okay", character: CharacterId): string {
  return character === "gojo" ? `gojo:${kind}:` : `${kind}:`;
}

function markKey(kind: "no" | "bad" | "back" | "okay", character: CharacterId, id: string): string {
  return `${markPrefix(kind, character)}${id}`;
}

function markCatalog(kind: "no" | "bad" | "back" | "okay", character: CharacterId): string {
  return `catalog:${kind}:${character}`;
}

function pieceKey(sourceName: string, postId: number): string {
  return `${sourceName}:${postId}`;
}

function readPiece(sourceName: unknown, postId: unknown): { sourceName: string; postId: number } | null {
  if (typeof sourceName !== "string" || !SOURCES.has(sourceName)) return null;
  if (typeof postId !== "number" || !Number.isInteger(postId) || postId < 1 || postId > 2_000_000_000) return null;
  return { sourceName, postId };
}

function reviewId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9-]{8,80}$/.test(value) ? value : null;
}

export function readMove(body: Record<string, unknown>): MoveRequest | { error: string } {
  if (!isCharacter(body.character)) return { error: "empty" };
  const from = body.from;
  const to = body.to;
  if (from !== "rated" && from !== "no" && from !== "bad") return { error: "empty" };
  if (to !== "no" && to !== "bad" && to !== "feed" && to !== "delete") return { error: "empty" };
  if (from === "rated" && to === "feed") return { error: "A rated picture cannot move back to rated." };
  if (from !== "rated" && (to === "rated" || to === "delete")) {
    return { error: "An unrated picture cannot move to rated." };
  }
  if (from === to) return { error: "empty" };
  if (from === "rated") {
    const id = reviewId(body.id);
    if (!id) return { error: "empty" };
    return { character: body.character, from, to, id, sourceName: null, postId: null };
  }
  const piece = readPiece(body.sourceName, body.postId);
  if (!piece) return { error: "empty" };
  return {
    character: body.character,
    from,
    to,
    id: null,
    sourceName: piece.sourceName,
    postId: piece.postId,
  };
}

function characterOf(value: unknown): CharacterId {
  return value === "gojo" ? "gojo" : "natsuki";
}

async function readReview(kv: Kv, id: string): Promise<ReviewRow | null> {
  const raw = await kv.get(`review:${id}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const piece = readPiece(parsed.sourceName, parsed.postId);
    if (!piece || typeof parsed.id !== "string") return null;
    return {
      id: parsed.id,
      sourceName: piece.sourceName,
      postId: piece.postId,
      imageUrl: typeof parsed.imageUrl === "string" ? parsed.imageUrl : null,
      artist: typeof parsed.artist === "string" ? parsed.artist : null,
      character: characterOf(parsed.character),
    };
  } catch {
    return null;
  }
}

async function reviewsForPicture(
  kv: Kv,
  sourceName: string,
  postId: number,
  character: CharacterId,
): Promise<ReviewRow[]> {
  const ids = await catalogIds(kv, "catalog:reviews", "review:");
  const rows: ReviewRow[] = [];
  for (const id of ids) {
    const review = await readReview(kv, id);
    if (!review) continue;
    if (review.sourceName === sourceName && review.postId === postId && review.character === character) {
      rows.push(review);
    }
  }
  return rows;
}

async function dropReview(kv: Kv, review: ReviewRow) {
  await kv.put(`gone:${review.id}`, "1");
  await addCatalogId(kv, "catalog:gone", review.id);
  await removeCatalogId(kv, "catalog:reviews", review.id);
  await releasePicture(kv, review.sourceName, review.postId, review.id, review.character);
  await kv.delete(`review:${review.id}`);
}

async function markHidden(
  kv: Kv,
  kind: "no" | "bad",
  character: CharacterId,
  id: string,
  imageUrl: string | null,
  artist: string | null,
) {
  const restore = kind === "no" ? "back" : "okay";
  await kv.delete(markKey(restore, character, id));
  await kv.put(markKey(kind, character, id), JSON.stringify({ imageUrl, artist }));
  await removeCatalogId(kv, markCatalog(restore, character), id);
  await addCatalogId(kv, markCatalog(kind, character), id);
}

async function clearHidden(kv: Kv, kind: "no" | "bad", character: CharacterId, id: string, restoreFeed: boolean) {
  const restore = kind === "no" ? "back" : "okay";
  await kv.delete(markKey(kind, character, id));
  await removeCatalogId(kv, markCatalog(kind, character), id);
  if (!restoreFeed) return;
  await kv.put(markKey(restore, character, id), "1");
  await addCatalogId(kv, markCatalog(restore, character), id);
}

async function hiddenMeta(
  kv: Kv,
  kind: "no" | "bad",
  character: CharacterId,
  id: string,
): Promise<{ imageUrl: string | null; artist: string | null } | null> {
  const value = await kv.get(markKey(kind, character, id));
  if (!value) return null;
  if (value === "1") return { imageUrl: null, artist: null };
  try {
    const parsed = JSON.parse(value) as { imageUrl?: unknown; artist?: unknown };
    return {
      imageUrl: typeof parsed.imageUrl === "string" ? parsed.imageUrl : null,
      artist: typeof parsed.artist === "string" ? parsed.artist : null,
    };
  } catch {
    return { imageUrl: null, artist: null };
  }
}

export async function movePicture(
  reviews: Kv,
  rejected: Kv,
  move: MoveRequest,
): Promise<{ ok: true; removed: string[] } | { error: string }> {
  if (move.from === "rated") {
    const review = move.id ? await readReview(reviews, move.id) : null;
    if (!review || review.character !== move.character) return { error: "empty" };
    const same = await reviewsForPicture(reviews, review.sourceName, review.postId, review.character);
    const doomed = same.some((row) => row.id === review.id) ? same : [review, ...same];
    const id = pieceKey(review.sourceName, review.postId);
    if (move.to === "no" || move.to === "bad") {
      const other = move.to === "no" ? "bad" : "no";
      await clearHidden(rejected, other, review.character, id, false);
      await markHidden(rejected, move.to, review.character, id, review.imageUrl, review.artist);
    }
    for (const row of doomed) await dropReview(reviews, row);
    return { ok: true, removed: doomed.map((row) => row.id) };
  }

  const sourceName = move.sourceName;
  const postId = move.postId;
  if (!sourceName || postId === null) return { error: "empty" };
  const id = pieceKey(sourceName, postId);
  const current = await hiddenMeta(rejected, move.from, move.character, id);
  if (!current) return { error: "empty" };

  if (move.to === "feed") {
    await clearHidden(rejected, move.from, move.character, id, true);
    return { ok: true, removed: [] };
  }
  if (move.to !== "no" && move.to !== "bad") return { error: "An unrated picture cannot move to rated." };
  await clearHidden(rejected, move.from, move.character, id, false);
  await markHidden(rejected, move.to, move.character, id, current.imageUrl, current.artist);
  return { ok: true, removed: [] };
}
