export type CharacterId = "natsuki" | "gojo";

export const CHARACTERS: CharacterId[] = ["natsuki", "gojo"];

export function parseCharacter(value: unknown): CharacterId {
  return value === "gojo" ? "gojo" : "natsuki";
}

export function isCharacter(value: unknown): value is CharacterId {
  return value === "natsuki" || value === "gojo";
}

export function characterName(id: CharacterId): string {
  return id === "gojo" ? "Gojo" : "Natsuki";
}

export function fanartLabel(id: CharacterId): string {
  return id === "gojo" ? "Gojo fanart" : "Natsuki fanart";
}
