import type { Kv } from "./held.ts";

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

type Catalog = {
  complete: boolean;
  ids: string[];
};

const WAIT_KEY = "catalog:wait";

function parseCatalog(raw: string | null): Catalog | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return { complete: false, ids: parsed.filter((id): id is string => typeof id === "string") };
    }
    if (!parsed || typeof parsed !== "object") return null;
    const record = parsed as { complete?: unknown; ids?: unknown };
    if (!Array.isArray(record.ids)) return null;
    return {
      complete: record.complete === true,
      ids: record.ids.filter((id): id is string => typeof id === "string"),
    };
  } catch {
    return null;
  }
}

async function writeCatalog(kv: Kv, key: string, catalog: Catalog) {
  await kv.put(key, JSON.stringify({ complete: catalog.complete, ids: catalog.ids }));
}

async function rebuild(kv: Kv, key: string, prefix: string, current: Catalog | null): Promise<string[] | null> {
  if (await kv.get(WAIT_KEY)) return current?.ids ?? null;
  try {
    const ids = await listPrefixed(kv, prefix);
    await writeCatalog(kv, key, { complete: true, ids });
    return ids;
  } catch {
    await kv.put(WAIT_KEY, "1", { expirationTtl: 3600 });
    return current?.ids ?? null;
  }
}

export async function catalogIds(kv: Kv, key: string, prefix: string): Promise<string[]> {
  const stored = parseCatalog(await kv.get(key));
  if (stored?.complete) return stored.ids;
  const rebuilt = await rebuild(kv, key, prefix, stored);
  if (rebuilt !== null) return rebuilt;
  throw new Error("The note list is not ready yet.");
}

export async function addCatalogId(kv: Kv, key: string, id: string) {
  const stored = parseCatalog(await kv.get(key));
  if (!stored || stored.ids.includes(id)) return;
  stored.ids.push(id);
  await writeCatalog(kv, key, stored);
}

export async function removeCatalogId(kv: Kv, key: string, id: string) {
  const stored = parseCatalog(await kv.get(key));
  if (!stored || !stored.ids.includes(id)) return;
  stored.ids = stored.ids.filter((item) => item !== id);
  await writeCatalog(kv, key, stored);
}
