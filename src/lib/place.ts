import type { CharacterId } from "@/lib/character";
import { activeCharacter } from "@/lib/chosen-character";
import type { Piece } from "@/lib/piece";

const KEYS: Record<CharacterId, string> = {
  natsuki: "pink-margin.place.v1",
  gojo: "pink-margin.gojo.place.v1",
};

export type Draft = {
  score: number | null;
  like: string;
  dislike: string;
};

export const EMPTY_DRAFT: Draft = { score: null, like: "", dislike: "" };

export type Place = {
  piece: Piece;
  draft: Draft;
};

function isPiece(value: unknown): value is Piece {
  if (!value || typeof value !== "object") return false;
  const piece = value as Piece;
  return (
    typeof piece.postId === "number" &&
    typeof piece.artist === "string" &&
    typeof piece.imageUrl === "string" &&
    piece.imageUrl.length > 0 &&
    typeof piece.width === "number" &&
    typeof piece.height === "number" &&
    typeof piece.boardUrl === "string" &&
    typeof piece.sourceName === "string" &&
    (piece.originLabel === null || typeof piece.originLabel === "string") &&
    (piece.originUrl === null || typeof piece.originUrl === "string")
  );
}

function draftFrom(value: unknown): Draft {
  if (!value || typeof value !== "object") return EMPTY_DRAFT;
  const draft = value as Draft;
  const score =
    draft.score === null || (typeof draft.score === "number" && draft.score >= 1 && draft.score <= 10)
      ? draft.score
      : null;
  const like = typeof draft.like === "string" ? draft.like.slice(0, 400) : "";
  const dislike = typeof draft.dislike === "string" ? draft.dislike.slice(0, 400) : "";
  return { score, like, dislike };
}

export function readPlace(character: CharacterId = activeCharacter()): Place | null {
  try {
    const raw = localStorage.getItem(KEYS[character]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: number; piece?: unknown; draft?: unknown };
    if (parsed.version !== 1 || !isPiece(parsed.piece)) return null;
    return { piece: parsed.piece, draft: draftFrom(parsed.draft) };
  } catch {
    return null;
  }
}

export function writePlace(place: Place, character: CharacterId = activeCharacter()) {
  try {
    localStorage.setItem(
      KEYS[character],
      JSON.stringify({
        version: 1,
        piece: place.piece,
        draft: {
          score: place.draft.score,
          like: place.draft.like.slice(0, 400),
          dislike: place.draft.dislike.slice(0, 400),
        },
      }),
    );
  } catch {
    // Private mode can refuse the write. The desk still works for this visit.
  }
}
