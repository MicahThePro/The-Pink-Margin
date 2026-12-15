import type { Piece } from "@/lib/piece";
import { pullPiece } from "@/lib/pull-piece";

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
    let message = "The art index didn't answer. Try again.";
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // The status is enough.
    }
    throw new Error(message);
  }
  return (await response.json()) as Piece;
}
