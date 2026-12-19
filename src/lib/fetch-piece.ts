import type { CharacterId } from "@/lib/character";
import { activeCharacter } from "@/lib/chosen-character";
import type { Piece } from "@/lib/piece";
import { pullPiece } from "@/lib/pull-piece";

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

function isPiece(value: unknown): value is Piece {
  if (!value || typeof value !== "object") return false;
  const piece = value as Piece;
  return typeof piece.postId === "number" && typeof piece.imageUrl === "string" && piece.imageUrl.length > 0;
}

export async function fetchNextPiece(character: CharacterId = activeCharacter()): Promise<Piece> {
  const origin = apiOrigin();
  if (!origin) return pullPiece({ data: { character } });
  const response = await fetch(`${origin}/api/piece?character=${character}`);
  if (!response.ok) throw new Error("unavailable");
  const body: unknown = await response.json();
  if (!isPiece(body)) throw new Error("unavailable");
  return body;
}
