export function artistLabel(name: string): string {
  const trimmed = name.trim();
  if (trimmed === "" || trimmed === "Unknown artist") return "No name";
  return trimmed;
}

export type Piece = {
  postId: number;
  artist: string;
  imageUrl: string;
  width: number;
  height: number;
  boardUrl: string;
  sourceName: string;
  originLabel: string | null;
  originUrl: string | null;
};
