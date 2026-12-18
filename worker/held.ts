export interface Kv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

export async function listPrefixed(kv: Kv, prefix: string): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.list({ prefix, cursor });
    for (const key of page.keys) ids.push(key.name.slice(prefix.length));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return ids;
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

export async function holdPicture(kv: Kv, sourceName: string, postId: number, reviewId: string) {
  const key = `saved:${sourceName}:${postId}`;
  const ids = await readIds(kv, key);
  if (!ids.includes(reviewId)) ids.push(reviewId);
  await kv.put(key, JSON.stringify(ids));
}

export async function releasePicture(kv: Kv, sourceName: string, postId: number, reviewId: string) {
  const key = `saved:${sourceName}:${postId}`;
  const ids = (await readIds(kv, key)).filter((id) => id !== reviewId);
  if (ids.length === 0) await kv.delete(key);
  else await kv.put(key, JSON.stringify(ids));
}

export async function heldPieceIds(kv: Kv): Promise<Set<string>> {
  return new Set(await listPrefixed(kv, "saved:"));
}

export function pieceIsHeld(ids: ReadonlySet<string>, sourceName: string, postId: number): boolean {
  return ids.has(`${sourceName}:${postId}`);
}
