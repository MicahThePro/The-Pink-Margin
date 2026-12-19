import type { CharacterId } from "@/lib/character";
import { activeCharacter } from "@/lib/chosen-character";
import type { Piece } from "@/lib/piece";

const KEYS: Record<CharacterId, string> = {
  natsuki: "pink-margin.natsuki-check.v1",
  gojo: "pink-margin.gojo-check.v1",
};

export function pieceKey(piece: Pick<Piece, "sourceName" | "postId">): string {
  return `${piece.sourceName}:${piece.postId}`;
}

type Memory = {
  no: string[];
  yes: string[];
  bad: string[];
};

function ids(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
}

// Older visits stored nos in this key. Drop those once so a reload shows them again.
// Later nos stay. Shelf and drafts live under other keys.
function wipeOldNos() {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(KEYS.natsuki);
    const parsed = raw ? (JSON.parse(raw) as { version?: number; no?: unknown; yes?: unknown; wiped?: unknown }) : null;
    if (parsed?.version === 1 && parsed.wiped === 1) return;
    const yes = parsed?.version === 1 ? ids(parsed.yes) : [];
    localStorage.setItem(KEYS.natsuki, JSON.stringify({ version: 1, wiped: 1, no: [], yes }));
  } catch {
    // Private mode can refuse the write. This visit still shows the pictures.
  }
}

wipeOldNos();

function read(character: CharacterId): Memory {
  try {
    const raw = localStorage.getItem(KEYS[character]);
    if (!raw) return { no: [], yes: [], bad: [] };
    const parsed = JSON.parse(raw) as { version?: number; no?: unknown; yes?: unknown; bad?: unknown; wiped?: unknown };
    if (parsed.version !== 1 || parsed.wiped !== 1) return { no: [], yes: ids(parsed.yes), bad: [] };
    return { no: ids(parsed.no), yes: ids(parsed.yes), bad: ids(parsed.bad) };
  } catch {
    return { no: [], yes: [], bad: [] };
  }
}

function write(character: CharacterId, memory: Memory) {
  try {
    localStorage.setItem(
      KEYS[character],
      JSON.stringify({ version: 1, wiped: 1, no: memory.no, yes: memory.yes, bad: memory.bad }),
    );
  } catch {
    // Private mode can refuse the write. This visit still skips the picture.
  }
}

export function isRejected(piece: Pick<Piece, "sourceName" | "postId">, character: CharacterId = activeCharacter()): boolean {
  const memory = read(character);
  const key = pieceKey(piece);
  return memory.no.includes(key) || memory.bad.includes(key);
}

export function questionSettled(piece: Pick<Piece, "sourceName" | "postId">, character: CharacterId = activeCharacter()): boolean {
  const key = pieceKey(piece);
  const memory = read(character);
  return memory.yes.includes(key) || memory.no.includes(key);
}

export function sayYes(piece: Pick<Piece, "sourceName" | "postId">, character: CharacterId = activeCharacter()) {
  const key = pieceKey(piece);
  const memory = read(character);
  if (!memory.yes.includes(key)) memory.yes.push(key);
  write(character, memory);
}

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

export function sayNo(piece: Pick<Piece, "sourceName" | "postId">, character: CharacterId = activeCharacter()) {
  const key = pieceKey(piece);
  const memory = read(character);
  if (!memory.no.includes(key)) memory.no.push(key);
  memory.yes = memory.yes.filter((id) => id !== key);
  write(character, memory);
}

export function sayBad(piece: Pick<Piece, "sourceName" | "postId">, character: CharacterId = activeCharacter()) {
  const key = pieceKey(piece);
  const memory = read(character);
  if (!memory.bad.includes(key)) memory.bad.push(key);
  write(character, memory);
}

export function clearLocalBad(ids: string[], character: CharacterId = "natsuki") {
  const drop = new Set(ids);
  if (drop.size === 0) return;
  const memory = read(character);
  const bad = memory.bad.filter((id) => !drop.has(id));
  if (bad.length === memory.bad.length) return;
  write(character, { no: memory.no, yes: memory.yes, bad });
}

export function clearLocalNos(ids: string[], character: CharacterId = "natsuki") {
  const drop = new Set(ids);
  if (drop.size === 0) return;
  const memory = read(character);
  const no = memory.no.filter((id) => !drop.has(id));
  if (no.length === memory.no.length) return;
  write(character, { no, yes: memory.yes, bad: memory.bad });
}

export async function publishRejection(
  piece: Pick<Piece, "sourceName" | "postId" | "imageUrl" | "artist">,
  character: CharacterId = activeCharacter(),
) {
  const origin = apiOrigin();
  if (!origin) return;
  try {
    await fetch(`${origin}/api/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceName: piece.sourceName,
        postId: piece.postId,
        imageUrl: piece.imageUrl,
        artist: piece.artist,
        character,
      }),
    });
  } catch {
    // This browser already hid the picture. The shared list updates on the next try.
  }
}

export async function publishFlag(
  piece: Pick<Piece, "sourceName" | "postId" | "imageUrl" | "artist">,
  character: CharacterId = activeCharacter(),
) {
  const origin = apiOrigin();
  if (!origin) return;
  try {
    await fetch(`${origin}/api/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceName: piece.sourceName,
        postId: piece.postId,
        imageUrl: piece.imageUrl,
        artist: piece.artist,
        character,
      }),
    });
  } catch {
    // This browser already hid the picture. The shared list updates on the next try.
  }
}

export async function hiddenForEveryone(
  piece: Pick<Piece, "sourceName" | "postId">,
  character: CharacterId = activeCharacter(),
): Promise<boolean> {
  const origin = apiOrigin();
  if (!origin) return false;
  try {
    const response = await fetch(
      `${origin}/api/reject?sourceName=${encodeURIComponent(piece.sourceName)}&postId=${piece.postId}&character=${character}`,
    );
    if (!response.ok) return false;
    const body = (await response.json()) as { hidden?: boolean };
    return body.hidden === true;
  } catch {
    return false;
  }
}
