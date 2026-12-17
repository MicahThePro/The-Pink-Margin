function pieceKey(piece: { sourceName: string; postId: number }) {
  return `${piece.sourceName}:${piece.postId}`;
}

/** A fresh Next one skips pictures already on the shelf, and pictures with a score, until removed. */
export function skipFreshPiece(
  piece: { sourceName: string; postId: number },
  shelf: { sourceName: string; postId: number }[],
  scored: ReadonlySet<string>,
  released: ReadonlySet<string>,
): boolean {
  const key = pieceKey(piece);
  const onShelf = shelf.some((item) => pieceKey(item) === key);
  if (onShelf) return true;
  if (released.has(key)) return false;
  return scored.has(key);
}
