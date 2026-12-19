import { parseCharacter } from "@/lib/character";
import { activeCharacter } from "@/lib/chosen-character";
import { allShelfReviews, shelfReviews, type Review } from "@/lib/reviews";

const SHARED_KEY = "pink-margin.shared.v1";

let sentIds: Set<string> | null = null;
const withheld = new Set<string>();

export function withholdNotes(ids: string[]) {
  for (const id of ids) {
    if (id.length > 0) withheld.add(id);
  }
}

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

function alreadySent(): Set<string> {
  if (sentIds) return sentIds;
  sentIds = new Set();
  if (typeof window === "undefined") return sentIds;
  try {
    const raw = window.localStorage.getItem(SHARED_KEY);
    if (!raw) return sentIds;
    const parsed = JSON.parse(raw) as { version?: number; ids?: unknown };
    if (parsed.version !== 1 || !Array.isArray(parsed.ids)) return sentIds;
    for (const id of parsed.ids) {
      if (typeof id === "string") sentIds.add(id);
    }
  } catch {
    sentIds = new Set();
  }
  return sentIds;
}

function rememberSent(id: string) {
  const ids = alreadySent();
  if (ids.has(id)) return;
  ids.add(id);
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SHARED_KEY, JSON.stringify({ version: 1, ids: [...ids] }));
}

export function notesStillLocal(reviews: Review[]): Review[] {
  const sent = alreadySent();
  return reviews.filter((review) => !sent.has(review.id) && !withheld.has(review.id));
}

export async function publishReview(review: Review) {
  if (withheld.has(review.id) || alreadySent().has(review.id)) return;
  const origin = apiOrigin();
  if (!origin) return;
  try {
    const response = await fetch(`${origin}/api/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: review.id,
        postId: review.postId,
        imageUrl: review.imageUrl,
        artist: review.artist,
        boardUrl: review.boardUrl,
        sourceName: review.sourceName,
        score: review.score,
        like: review.like,
        dislike: review.dislike,
        savedAt: review.savedAt,
        character: parseCharacter(review.character ?? activeCharacter()),
      }),
    });
    if (response.ok) rememberSent(review.id);
  } catch {
    // The shelf copy is already saved in this browser.
  }
}

export async function publishReviews(reviews: Review[]) {
  const pending = notesStillLocal(reviews);
  for (let index = 0; index < pending.length; index += 4) {
    await Promise.all(pending.slice(index, index + 4).map((review) => publishReview(review)));
  }
}

export async function shareOlderNotes() {
  await publishReviews(allShelfReviews());
}

export { shelfReviews };
