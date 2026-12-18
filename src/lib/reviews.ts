import { useSyncExternalStore } from "react";

const KEY = "pink-margin.reviews.v1";

export type Review = {
  id: string;
  postId: number;
  imageUrl: string;
  artist: string;
  boardUrl: string;
  sourceName: string;
  originLabel: string | null;
  originUrl: string | null;
  score: number | null;
  like: string;
  dislike: string;
  savedAt: number;
};

const EMPTY: Review[] = [];
const listeners = new Set<() => void>();
let memory: Review[] | null = null;

function isReview(value: unknown): value is Review {
  if (!value || typeof value !== "object") return false;
  const v = value as Review;
  return (
    typeof v.id === "string" &&
    typeof v.postId === "number" &&
    typeof v.imageUrl === "string" &&
    typeof v.artist === "string" &&
    typeof v.boardUrl === "string" &&
    typeof v.sourceName === "string" &&
    (v.originLabel === null || typeof v.originLabel === "string") &&
    (v.originUrl === null || typeof v.originUrl === "string") &&
    typeof v.like === "string" &&
    typeof v.dislike === "string" &&
    (v.score === null || (typeof v.score === "number" && v.score >= 1 && v.score <= 10)) &&
    typeof v.savedAt === "number"
  );
}

function read(): Review[] {
  if (memory) return memory;
  memory = EMPTY;
  if (typeof window === "undefined") return memory;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return memory;
    const parsed = JSON.parse(raw) as { version?: number; reviews?: unknown };
    if (parsed.version !== 1 || !Array.isArray(parsed.reviews)) return memory;
    memory = parsed.reviews.filter(isReview);
  } catch {
    memory = EMPTY;
  }
  return memory;
}

function emit() {
  for (const listener of listeners) listener();
}

function write(next: Review[]) {
  memory = next;
  window.localStorage.setItem(KEY, JSON.stringify({ version: 1, reviews: next }));
  emit();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerReviews(): Review[] {
  return EMPTY;
}

export function useReviews(): Review[] {
  return useSyncExternalStore(subscribe, read, getServerReviews);
}

export function shelfReviews(): Review[] {
  return read().slice();
}

export function shelfPieces(): { sourceName: string; postId: number }[] {
  return read().map((review) => ({ sourceName: review.sourceName, postId: review.postId }));
}

export function isOnShelf(piece: { sourceName: string; postId: number }): boolean {
  return read().some((review) => review.sourceName === piece.sourceName && review.postId === piece.postId);
}

export function addReview(review: Review) {
  write([review, ...read()]);
}

export function removeReview(id: string) {
  write(read().filter((review) => review.id !== id));
}

export function removeReviews(ids: string[]) {
  const drop = new Set(ids.filter((id) => id.length > 0));
  if (drop.size === 0) return;
  const current = read();
  const next = current.filter((review) => !drop.has(review.id));
  if (next.length !== current.length) write(next);
}
