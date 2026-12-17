import type { Piece } from "@/lib/piece";

const KEY = "pink-margin.natsuki-check.v1";

export function pieceKey(piece: Pick<Piece, "sourceName" | "postId">): string {
  return `${piece.sourceName}:${piece.postId}`;
}

type Memory = {
  no: string[];
  yes: string[];
};

function read(): Memory {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { no: [], yes: [] };
    const parsed = JSON.parse(raw) as { version?: number; no?: unknown; yes?: unknown };
    if (parsed.version !== 1) return { no: [], yes: [] };
    const no = Array.isArray(parsed.no) ? parsed.no.filter((id) => typeof id === "string") : [];
    const yes = Array.isArray(parsed.yes) ? parsed.yes.filter((id) => typeof id === "string") : [];
    return { no, yes };
  } catch {
    return { no: [], yes: [] };
  }
}

function write(memory: Memory) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, no: memory.no, yes: memory.yes }));
  } catch {
    // Private mode can refuse the write. This visit still skips the picture.
  }
}

export function isRejected(piece: Pick<Piece, "sourceName" | "postId">): boolean {
  return read().no.includes(pieceKey(piece));
}

export function questionSettled(piece: Pick<Piece, "sourceName" | "postId">): boolean {
  const key = pieceKey(piece);
  const memory = read();
  return memory.yes.includes(key) || memory.no.includes(key);
}

export function sayYes(piece: Pick<Piece, "sourceName" | "postId">) {
  const key = pieceKey(piece);
  const memory = read();
  if (!memory.yes.includes(key)) memory.yes.push(key);
  write(memory);
}

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

export function sayNo(piece: Pick<Piece, "sourceName" | "postId">) {
  const key = pieceKey(piece);
  const memory = read();
  if (!memory.no.includes(key)) memory.no.push(key);
  memory.yes = memory.yes.filter((id) => id !== key);
  write(memory);
}

export async function publishRejection(piece: Pick<Piece, "sourceName" | "postId">) {
  const origin = apiOrigin();
  if (!origin) return;
  try {
    await fetch(`${origin}/api/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceName: piece.sourceName, postId: piece.postId }),
    });
  } catch {
    // This browser already hid the picture. The shared list updates on the next try.
  }
}

export async function hiddenForEveryone(piece: Pick<Piece, "sourceName" | "postId">): Promise<boolean> {
  const origin = apiOrigin();
  if (!origin) return false;
  try {
    const response = await fetch(
      `${origin}/api/reject?sourceName=${encodeURIComponent(piece.sourceName)}&postId=${piece.postId}`,
    );
    if (!response.ok) return false;
    const body = (await response.json()) as { hidden?: boolean };
    return body.hidden === true;
  } catch {
    return false;
  }
}
