export function mergeNotes<T extends { id: string; savedAt: number }>(shared: T[], shelf: T[]): T[] {
  const byId = new Map<string, T>();
  for (const review of shared) byId.set(review.id, review);
  for (const review of shelf) {
    if (!byId.has(review.id)) byId.set(review.id, review);
  }
  return [...byId.values()].sort((a, b) => b.savedAt - a.savedAt);
}
