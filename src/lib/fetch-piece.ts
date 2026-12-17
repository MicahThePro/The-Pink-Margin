import type { Piece } from "@/lib/piece";
import { pullPiece } from "@/lib/pull-piece";

export const PIECE_ERROR = "Couldn't get a piece. Try again.";

const KNOWN_ERRORS: Record<string, string> = {
  "The art index didn't answer. Try again.": PIECE_ERROR,
  "No general-rated pieces came back. Try again.": "Nothing came back. Try again.",
  "Couldn't find a new piece. Try again.": "Couldn't find a new one. Try again.",
};

export function pieceError(message: string | undefined): string {
  if (!message) return PIECE_ERROR;
  return KNOWN_ERRORS[message] ?? message;
}

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

export async function fetchNextPiece(): Promise<Piece> {
  const origin = apiOrigin();
  if (!origin) return pullPiece();
  const response = await fetch(`${origin}/api/piece`);
  if (!response.ok) {
    let message = PIECE_ERROR;
    try {
      const body = (await response.json()) as { error?: string };
      message = pieceError(body.error);
    } catch {
      // The status is enough.
    }
    throw new Error(message);
  }
  return (await response.json()) as Piece;
}
