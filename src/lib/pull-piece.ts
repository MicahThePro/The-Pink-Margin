import { createServerFn } from "@tanstack/react-start";
import type { Piece } from "@/lib/piece";

export const pullPiece = createServerFn({ method: "GET" }).handler(async (): Promise<Piece> => {
  const { drawPiece } = await import("@/server/fanart.server");
  return drawPiece();
});
