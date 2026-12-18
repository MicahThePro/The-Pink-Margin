import type { Review } from "@/lib/reviews";

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

export async function publishReview(review: Review) {
  const origin = apiOrigin();
  if (!origin) return;
  try {
    await fetch(`${origin}/api/review`, {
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
      }),
    });
  } catch {
    // The shelf copy is already saved in this browser.
  }
}

export async function publishReviews(reviews: Review[]) {
  for (let index = 0; index < reviews.length; index += 4) {
    await Promise.all(reviews.slice(index, index + 4).map((review) => publishReview(review)));
  }
}
