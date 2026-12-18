import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { imageSrc } from "@/lib/image-src";
import { mergeNotes } from "@/lib/merge-notes";
import { artistLabel } from "@/lib/piece";
import { publishReviews } from "@/lib/publish-review";
import { shelfReviews } from "@/lib/reviews";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "All the notes · Natsuki notes" }],
  }),
  component: AdminPage,
});

type StoredReview = {
  id: string;
  postId: number;
  imageUrl: string;
  artist: string;
  boardUrl: string;
  sourceName: string;
  score: number | null;
  like: string;
  dislike: string;
  savedAt: number;
};

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

function isStored(value: unknown): value is StoredReview {
  if (!value || typeof value !== "object") return false;
  const review = value as StoredReview;
  return (
    typeof review.id === "string" &&
    typeof review.postId === "number" &&
    typeof review.imageUrl === "string" &&
    typeof review.artist === "string" &&
    typeof review.boardUrl === "string" &&
    typeof review.sourceName === "string" &&
    (review.score === null || typeof review.score === "number") &&
    typeof review.like === "string" &&
    typeof review.dislike === "string" &&
    typeof review.savedAt === "number"
  );
}

async function askForNotes(password: string): Promise<{ reviews: StoredReview[] } | { error: string }> {
  const origin = apiOrigin();
  if (!origin) return { error: "Couldn't reach the notes." };
  try {
    const response = await fetch(`${origin}/api/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = (await response.json().catch(() => null)) as { error?: unknown; reviews?: unknown } | null;
    if (!response.ok) {
      const message = body && typeof body.error === "string" ? body.error.slice(0, 80) : "That isn't the password.";
      return { error: message };
    }
    const reviews = Array.isArray(body?.reviews) ? body.reviews.filter(isStored) : [];
    return { reviews };
  } catch {
    return { error: "Couldn't reach the notes." };
  }
}

function whenSaved(savedAt: number): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(savedAt);
}

function AdminPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [reviews, setReviews] = useState<StoredReview[] | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setRefusal(null);
    const result = await askForNotes(password);
    setPassword("");
    if ("error" in result) {
      setBusy(false);
      setReviews(null);
      setRefusal(result.error);
      return;
    }
    const shelf = shelfReviews();
    const storedIds = new Set(result.reviews.map((review) => review.id));
    setReviews(mergeNotes(result.reviews, shelf));
    setBusy(false);
    await publishReviews(shelf.filter((review) => !storedIds.has(review.id)));
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <SiteHeader className="sm:px-6" />
      <main className="mx-auto max-w-3xl px-4 py-6 pb-24 sm:px-6">
        <h1 className="font-display text-3xl tracking-tight">All the notes</h1>
        <p className="mt-1 text-sm text-muted">Saved from the shelf.</p>
        <form onSubmit={(event) => void submit(event)} className="mt-6 flex flex-col gap-2 sm:max-w-sm">
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-line bg-card px-3 text-base text-ink"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp disabled:opacity-50"
          >
            {busy ? "Hang on…" : "Show the notes"}
          </button>
          {refusal && (
            <p role="alert" className="text-sm font-medium text-stamp">
              {refusal}
            </p>
          )}
        </form>
        {reviews && reviews.length === 0 && <p className="mt-8 text-sm text-muted">Nothing stored yet.</p>}
        {reviews && reviews.length > 0 && (
          <ul className="mt-8 flex flex-col gap-4">
            {reviews.map((review) => (
              <li key={review.id} className="flex flex-col gap-3 border border-line bg-card p-2 sm:flex-row">
                <div className="flex h-40 items-center justify-center bg-paper-deep sm:h-36 sm:w-36 sm:shrink-0">
                  <img
                    src={imageSrc(review.imageUrl)}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 py-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-display text-3xl leading-none tabular-nums">
                      {review.score ?? "–"}
                      <span className="ml-1 text-base text-muted">{review.score === null ? "no score" : "/10"}</span>
                    </p>
                    <p className="text-sm text-muted">{whenSaved(review.savedAt)}</p>
                  </div>
                  <p className="text-sm text-muted">
                    {artistLabel(review.artist)}
                    <span className="mx-1.5">·</span>
                    {review.sourceName}
                  </p>
                  <p className="text-sm leading-6">
                    <span className="font-medium">Liked. </span>
                    {review.like}
                  </p>
                  <p className="text-sm leading-6">
                    <span className="font-medium">Didn't like. </span>
                    {review.dislike}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
