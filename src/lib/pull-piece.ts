import { createServerFn } from "@tanstack/react-start";
import { parseCharacter } from "@/lib/character";
import type { Piece } from "@/lib/piece";

export const pullPiece = createServerFn({ method: "GET" })
  .validator((data: { character?: string } | undefined) => ({
    character: parseCharacter(data?.character),
  }))
  .handler(async ({ data }): Promise<Piece> => {
    const { drawFreshPiece } = await import("@/server/fanart.server");
    return drawFreshPiece(undefined, data.character);
  });
