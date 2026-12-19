import { useSyncExternalStore } from "react";
import { parseCharacter, type CharacterId } from "@/lib/character";
import { activeCharacter, subscribeChosen } from "@/lib/chosen-character";

const KEYS: Record<CharacterId, string> = {
  natsuki: "pink-margin.reviews.v1",
  gojo: "pink-margin.gojo.reviews.v1",
};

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
  character?: CharacterId;
};

const EMPTY: Review[] = [];
const listeners = new Set<() => void>();
let memory: Review[] | null = null;
let memoryCharacter: CharacterId | null = null;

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

function stamp(review: Review, character: CharacterId): Review {
  return { ...review, character: parseCharacter(review.character ?? character) };
}

function readKey(character: CharacterId): Review[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEYS[character]);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as { version?: number; reviews?: unknown };
    if (parsed.version !== 1 || !Array.isArray(parsed.reviews)) return EMPTY;
    return parsed.reviews.filter(isReview).map((review) => stamp(review, character));
  } catch {
    return EMPTY;
  }
}

function read(): Review[] {
  const character = activeCharacter();
  if (memory && memoryCharacter === character) return memory;
  memoryCharacter = character;
  memory = readKey(character);
  return memory;
}

function emit() {
  for (const listener of listeners) listener();
}

function writeKey(character: CharacterId, next: Review[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEYS[character], JSON.stringify({ version: 1, reviews: next }));
  if (memoryCharacter === character) memory = next;
  emit();
}

function write(next: Review[]) {
  writeKey(activeCharacter(), next);
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const stopChosen = subscribeChosen(() => {
    memory = null;
    memoryCharacter = null;
    listener();
  });
  return () => {
    listeners.delete(listener);
    stopChosen();
  };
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

export function shelfReviewsFor(character: CharacterId): Review[] {
  return readKey(character);
}

export function allShelfReviews(): Review[] {
  return [...shelfReviewsFor("natsuki"), ...shelfReviewsFor("gojo")];
}

export function shelfPieces(): { sourceName: string; postId: number }[] {
  return read().map((review) => ({ sourceName: review.sourceName, postId: review.postId }));
}

export function isOnShelf(piece: { sourceName: string; postId: number }): boolean {
  return read().some((review) => review.sourceName === piece.sourceName && review.postId === piece.postId);
}

export function addReview(review: Review) {
  const character = activeCharacter();
  const current = read();
  if (current.some((item) => item.sourceName === review.sourceName && item.postId === review.postId)) return;
  write([{ ...review, character }, ...current]);
}

export function removeReview(id: string) {
  removeReviews([id]);
}

export function removeReviews(ids: string[]) {
  const drop = new Set(ids.filter((id) => id.length > 0));
  if (drop.size === 0) return;
  for (const character of ["natsuki", "gojo"] as const) {
    const current = character === memoryCharacter && memory ? memory : readKey(character);
    const next = current.filter((review) => !drop.has(review.id));
    if (next.length !== current.length) writeKey(character, next);
  }
}
