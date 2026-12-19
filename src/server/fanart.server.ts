import type { CharacterId } from "@/lib/character";
import type { Piece } from "@/lib/piece";

const UA = "PinkMargin/1.0 (general-rated fanart critique)";
const TAGS: Record<CharacterId, { danbooru: string; character: string }> = {
  natsuki: {
    danbooru: "natsuki_(doki_doki_literature_club) rating:g",
    character: "natsuki_(doki_doki_literature_club)",
  },
  gojo: {
    danbooru: "gojo_satoru rating:g",
    character: "gojo_satoru",
  },
};
const JSON_HEADERS = { "User-Agent": UA, Accept: "application/json" };
const STATIC_EXT = new Set(["jpg", "jpeg", "png", "gif", "webp"]);

const BLOCKED_PARTS = new Set([
  "nude",
  "nipples",
  "nipple",
  "pussy",
  "penis",
  "sex",
  "sexual",
  "cum",
  "oral",
  "fellatio",
  "paizuri",
  "masturbation",
  "bondage",
  "bikini",
  "swimsuit",
  "underwear",
  "panties",
  "bra",
  "anus",
  "cameltoe",
  "loli",
  "lolicon",
  "naked",
  "bottomless",
  "topless",
  "thong",
  "cleavage",
  "groping",
  "ahegao",
  "suggestive",
  "penetration",
  "rape",
  "incest",
  "vaginal",
  "areolae",
  "erection",
  "explicit",
  "sexually",
  "cumshot",
  "handjob",
  "footjob",
  "blowjob",
  "tentacle",
  "hentai",
  "sideboob",
  "underboob",
  "ass",
]);

const UNKNOWN_ARTISTS = new Set(["", "artist_request", "unknown_artist", "unknown", "banned_artist"]);

type DanbooruPost = {
  id: number;
  rating: string;
  file_url: string | null;
  large_file_url: string | null;
  image_width: number;
  image_height: number;
  tag_string: string;
  tag_string_artist: string;
  source: string | null;
  pixiv_id: number | null;
  file_ext: string;
  file_size: number;
};

type SafebooruPost = {
  id: number;
  rating?: string;
  file_url?: string;
  sample_url?: string;
  width?: number;
  height?: number;
  tags?: string;
  source?: string | null;
};

let deck: Piece[] = [];
let deckCharacter: CharacterId | null = null;
const seen: number[] = [];
const countCache = new Map<CharacterId, { n: number; at: number }>();

function isBlocked(tagString: string): boolean {
  for (const tag of tagString.split(/\s+/)) {
    if (!tag) continue;
    for (const part of tag.split("_")) {
      if (BLOCKED_PARTS.has(part)) return true;
    }
  }
  return false;
}

function formatArtist(tagString: string | null | undefined): string {
  const names = (tagString ?? "")
    .split(/\s+/)
    .map((tag) => tag.trim())
    .filter((tag) => tag && !UNKNOWN_ARTISTS.has(tag))
    .map((tag) => tag.replaceAll("_", " "));
  return names.length > 0 ? names.join(" & ") : "Unknown artist";
}

function labelHost(hostname: string): string {
  const host = hostname.replace(/^www\./, "");
  if (host.endsWith("deviantart.com")) return "DeviantArt";
  if (host === "x.com" || host.endsWith("twitter.com")) return "X";
  if (host.endsWith("pixiv.net") || host.endsWith("pximg.net")) return "Pixiv";
  if (host.endsWith("tumblr.com")) return "Tumblr";
  if (host.endsWith("instagram.com")) return "Instagram";
  if (host.endsWith("artstation.com")) return "ArtStation";
  if (host.endsWith("fanbox.cc")) return "Fanbox";
  if (host.endsWith("bsky.app") || host.endsWith("bsky.social")) return "Bluesky";
  if (host.endsWith("reddit.com")) return "Reddit";
  return host;
}

function originFrom(
  source: string | null | undefined,
  pixivId: number | null,
): { label: string | null; url: string | null } {
  if (pixivId) {
    return { label: "Pixiv", url: `https://www.pixiv.net/artworks/${pixivId}` };
  }
  const raw = (source ?? "").trim();
  if (!raw.startsWith("http://") && !raw.startsWith("https://")) return { label: null, url: null };
  let host = "";
  try {
    host = new URL(raw).hostname;
  } catch {
    return { label: null, url: null };
  }
  if (host.endsWith("donmai.us") || host.endsWith("safebooru.org")) return { label: null, url: null };
  const label = labelHost(host);
  if (host.endsWith("pximg.net")) return { label: "Pixiv", url: null };
  return { label, url: raw.startsWith("https://") ? raw : null };
}

function remember(id: number) {
  seen.push(id);
  if (seen.length > 120) seen.shift();
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: JSON_HEADERS,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`index ${response.status}`);
  return (await response.json()) as T;
}

async function danbooruCount(character: CharacterId): Promise<number> {
  const now = Date.now();
  const cached = countCache.get(character);
  if (cached && now - cached.at < 10 * 60 * 1000) return cached.n;
  const url = `https://danbooru.donmai.us/counts/posts.json?tags=${encodeURIComponent(TAGS[character].danbooru)}`;
  const body = await getJson<{ counts?: { posts?: number } }>(url);
  const n = body.counts?.posts ?? 0;
  if (n < 1) throw new Error("empty count");
  countCache.set(character, { n, at: now });
  return n;
}

function fromDanbooru(post: DanbooruPost, character: CharacterId): Piece | null {
  if (post.rating !== "g") return null;
  if (!STATIC_EXT.has(post.file_ext)) return null;
  if (!post.tag_string.includes(TAGS[character].character)) return null;
  if (isBlocked(post.tag_string)) return null;
  const imageUrl =
    (post.large_file_url?.startsWith("https://cdn.donmai.us/") ? post.large_file_url : null) ||
    (post.file_url?.startsWith("https://cdn.donmai.us/") && post.file_size < 7_000_000
      ? post.file_url
      : null);
  if (!imageUrl) return null;
  const origin = originFrom(post.source, post.pixiv_id);
  return {
    postId: post.id,
    artist: formatArtist(post.tag_string_artist),
    imageUrl,
    width: post.image_width,
    height: post.image_height,
    boardUrl: `https://danbooru.donmai.us/posts/${post.id}`,
    sourceName: "Danbooru",
    originLabel: origin.label,
    originUrl: origin.url,
  };
}

async function loadDanbooru(character: CharacterId): Promise<Piece[]> {
  const count = await danbooruCount(character);
  const pages = Math.max(1, Math.ceil(count / 100));
  const start = 1 + Math.floor(Math.random() * pages);
  for (let step = 0; step < 3; step++) {
    const page = ((start - 1 + step) % pages) + 1;
    const url = `https://danbooru.donmai.us/posts.json?tags=${encodeURIComponent(TAGS[character].danbooru)}&limit=100&page=${page}`;
    const posts = await getJson<DanbooruPost[]>(url);
    if (!Array.isArray(posts)) continue;
    const pieces = posts
      .map((post) => fromDanbooru(post, character))
      .filter((piece): piece is Piece => piece !== null);
    if (pieces.length > 0) return pieces;
  }
  return [];
}

function absoluteSafeUrl(url: string | undefined): string | null {
  if (!url) return null;
  const abs = url.startsWith("//") ? `https:${url}` : url;
  if (!abs.startsWith("https://safebooru.org/")) return null;
  return abs;
}

function fromSafebooru(post: SafebooruPost, character: CharacterId): Piece | null {
  const rating = (post.rating ?? "general").toLowerCase();
  if (rating !== "g" && rating !== "general" && rating !== "safe") return null;
  const tags = post.tags ?? "";
  if (!tags.includes(TAGS[character].character)) return null;
  if (isBlocked(tags)) return null;
  const imageUrl = absoluteSafeUrl(post.sample_url) ?? absoluteSafeUrl(post.file_url);
  if (!imageUrl) return null;
  const origin = originFrom(post.source, null);
  return {
    postId: post.id,
    artist: "Unknown artist",
    imageUrl,
    width: post.width ?? 0,
    height: post.height ?? 0,
    boardUrl: `https://safebooru.org/index.php?page=post&s=view&id=${post.id}`,
    sourceName: "Safebooru",
    originLabel: origin.label,
    originUrl: origin.url,
  };
}

async function loadSafebooru(character: CharacterId): Promise<Piece[]> {
  const tag = encodeURIComponent(TAGS[character].character);
  const countXml = await fetch(
    `https://safebooru.org/index.php?page=dapi&s=post&q=index&tags=${tag}&limit=0`,
    { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) },
  );
  if (!countXml.ok) throw new Error(`index ${countXml.status}`);
  const xml = await countXml.text();
  const count = Number(/count="(\d+)"/.exec(xml)?.[1] ?? 0);
  const pages = Math.max(1, Math.ceil(count / 100));
  const start = Math.floor(Math.random() * pages);
  for (let step = 0; step < 3; step++) {
    const pid = (start + step) % pages;
    const posts = await getJson<SafebooruPost[]>(
      `https://safebooru.org/index.php?page=dapi&s=post&q=index&tags=${tag}&limit=100&pid=${pid}&json=1`,
    );
    if (!Array.isArray(posts)) continue;
    const pieces = posts
      .map((post) => fromSafebooru(post, character))
      .filter((piece): piece is Piece => piece !== null);
    if (pieces.length > 0) return pieces;
  }
  return [];
}

function shuffle(pieces: Piece[]) {
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const swap = pieces[i];
    pieces[i] = pieces[j]!;
    pieces[j] = swap!;
  }
  return pieces;
}

async function loadBatch(character: CharacterId): Promise<Piece[]> {
  let pieces: Piece[] = [];
  try {
    pieces = await loadDanbooru(character);
  } catch {
    pieces = [];
  }
  if (pieces.length === 0) {
    try {
      pieces = await loadSafebooru(character);
    } catch {
      pieces = [];
    }
  }
  return pieces;
}

async function refill(character: CharacterId) {
  const pieces = await loadBatch(character);
  if (pieces.length === 0) throw new Error("empty");
  deck = shuffle(pieces);
  deckCharacter = character;
}

/** One piece with no shared deck, so a Worker isolate cannot mix requests. */
export async function drawFreshPiece(
  blocked?: (piece: Piece) => boolean,
  character: CharacterId = "natsuki",
): Promise<Piece> {
  for (let round = 0; round < 4; round++) {
    const piece = shuffle(await loadBatch(character)).find((item) => !blocked?.(item));
    if (piece) return piece;
  }
  throw new Error("empty");
}

export async function drawPiece(character: CharacterId = "natsuki"): Promise<Piece> {
  for (let attempt = 0; attempt < 4; attempt++) {
    if (deck.length === 0 || deckCharacter !== character) await refill(character);
    while (deck.length > 0) {
      const piece = deck.pop();
      if (!piece || seen.includes(piece.postId)) continue;
      remember(piece.postId);
      return piece;
    }
  }
  throw new Error("empty");
}
