import type { CharacterId } from "../src/lib/character.ts";
import { addCatalogId, catalogIds, listPrefixed, removeCatalogId } from "./catalog.ts";

export { listPrefixed };

export interface Kv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

async function readIds(kv: Kv, key: string): Promise<string[]> {
  const raw = await kv.get(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function savedPrefix(character: CharacterId): string {
  return character === "gojo" ? "gojo:saved:" : "saved:";
}

function savedKey(character: CharacterId, sourceName: string, postId: number): string {
  return `${savedPrefix(character)}${sourceName}:${postId}`;
}

export function savedCatalogKey(character: CharacterId): string {
  return character === "gojo" ? "catalog:saved:gojo" : "catalog:saved:natsuki";
}

export async function holdPicture(
  kv: Kv,
  sourceName: string,
  postId: number,
  reviewId: string,
  character: CharacterId = "natsuki",
) {
  const key = savedKey(character, sourceName, postId);
  const ids = await readIds(kv, key);
  if (!ids.includes(reviewId)) ids.push(reviewId);
  await kv.put(key, JSON.stringify(ids));
  await addCatalogId(kv, savedCatalogKey(character), `${sourceName}:${postId}`);
}

export async function releasePicture(
  kv: Kv,
  sourceName: string,
  postId: number,
  reviewId: string,
  character: CharacterId = "natsuki",
) {
  const key = savedKey(character, sourceName, postId);
  const ids = (await readIds(kv, key)).filter((id) => id !== reviewId);
  if (ids.length === 0) {
    await kv.delete(key);
    await removeCatalogId(kv, savedCatalogKey(character), `${sourceName}:${postId}`);
  } else await kv.put(key, JSON.stringify(ids));
}

export async function heldReviewIds(
  kv: Kv,
  sourceName: string,
  postId: number,
  character: CharacterId = "natsuki",
): Promise<string[]> {
  return readIds(kv, savedKey(character, sourceName, postId));
}

export async function heldPieceIds(kv: Kv, character: CharacterId = "natsuki"): Promise<Set<string>> {
  return new Set(await catalogIds(kv, savedCatalogKey(character), savedPrefix(character)));
}

export function pieceIsHeld(ids: ReadonlySet<string>, sourceName: string, postId: number): boolean {
  return ids.has(`${sourceName}:${postId}`);
}
