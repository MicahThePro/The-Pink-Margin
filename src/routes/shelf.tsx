import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { CharacterChoice } from "@/components/character-choice";
import { SiteHeader } from "@/components/site-header";
import { useChosen, writeChosen } from "@/lib/chosen-character";
import { imageSrc } from "@/lib/image-src";
import { artistLabel } from "@/lib/piece";
import { removeReview, useReviews, type Review } from "@/lib/reviews";
import { savedWhen } from "@/lib/saved-at";

export const Route = createFileRoute("/shelf")({
  head: () => ({
    meta: [{ title: "Shelf · Fanart notes" }],
  }),
  component: ShelfPage,
});

type Sort = "new" | "high" | "low";

const sorts: { id: Sort; label: string }[] = [
  { id: "new", label: "Latest" },
  { id: "high", label: "Highest" },
  { id: "low", label: "Lowest" },
];

function byScore(direction: "high" | "low") {
  return (a: Review, b: Review) => {
    if (a.score === null && b.score === null) return b.savedAt - a.savedAt;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    const diff = direction === "high" ? b.score - a.score : a.score - b.score;
    return diff || b.savedAt - a.savedAt;
  };
}

function ShelfPage() {
  const reviews = useReviews();
  const chosen = useChosen();
  const [sort, setSort] = useState<Sort>("new");

  if (!chosen) {
    return <CharacterChoice onPick={(character) => writeChosen(character)} />;
  }

  const ordered = useMemo(() => {
    const next = [...reviews];
    if (sort === "high") next.sort(byScore("high"));
    else if (sort === "low") next.sort(byScore("low"));
    else next.sort((a, b) => b.savedAt - a.savedAt);
    return next;
  }, [reviews, sort]);

  const rated = reviews.filter((review) => review.score !== null);
  const average =
    rated.length === 0
      ? null
      : Math.round(
          (rated.reduce((sum, review) => sum + (review.score ?? 0), 0) / rated.length) * 10,
        ) / 10;

  function download() {
    const blob = new Blob([JSON.stringify({ version: 1, reviews }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = chosen === "gojo" ? "gojo-notes.json" : "natsuki-notes.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
        <SiteHeader className="sm:px-6" />
      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl tracking-tight">Shelf</h1>
            <p className="mt-1 text-sm text-muted">
              {reviews.length === 0
                ? "No notes yet."
                : average === null
                  ? `${reviews.length} ${reviews.length === 1 ? "note" : "notes"}, no scores`
                  : `${reviews.length} ${reviews.length === 1 ? "note" : "notes"}, averaging ${average}`}
            </p>
          </div>
          {reviews.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-2" role="group" aria-label="Sort these notes">
                {sorts.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={sort === option.id}
                    onClick={() => setSort(option.id)}
                    className={clsx(
                      "h-11 rounded-full border px-4 text-sm",
                      sort === option.id
                        ? "border-stamp bg-card text-ink"
                        : "border-line bg-card text-muted",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={download}
                className="h-11 rounded-full border border-line bg-card px-4 text-sm text-ink"
              >
                Download a copy
              </button>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <div className="mt-8 border border-line bg-card px-6 py-16 text-center">
            <p className="font-display text-2xl tracking-tight">Nothing on the shelf yet.</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {ordered.map((review) => (
              <li key={review.id} className="min-w-0">
                <NoteCard review={review} />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-8 text-sm text-muted">Saved in this browser only.</p>
      </main>
    </div>
  );
}

function NoteCard({ review }: { review: Review }) {
  const [confirm, setConfirm] = useState(false);

  return (
    <article className="flex h-full flex-col border border-line bg-card p-2">
      <div className="flex aspect-square items-center justify-center bg-paper-deep">
        <img
          src={imageSrc(review.imageUrl)}
          alt=""
          referrerPolicy="no-referrer"
          className="max-h-full max-w-full object-contain"
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 px-2 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="shrink-0 font-display text-3xl leading-none tabular-nums">
            {review.score ?? "–"}
            <span className="ml-1 text-base text-muted">
              {review.score === null ? "no score" : "/10"}
            </span>
          </p>
          <time dateTime={new Date(review.savedAt).toISOString()} className="text-right text-sm leading-5 text-muted">
            {savedWhen(review.savedAt)}
          </time>
        </div>
        <p className="text-sm text-muted">{artistLabel(review.artist)}</p>
        <p className="text-sm leading-6">
          <span className="font-medium">Liked. </span>
          {review.like}
        </p>
        <p className="text-sm leading-6">
          <span className="font-medium">Didn't like. </span>
          {review.dislike}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <a
            href={review.originUrl ?? review.boardUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 text-sm text-ink underline decoration-line underline-offset-4"
          >
            {review.originLabel ?? review.sourceName}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => {
              if (confirm) removeReview(review.id);
              else setConfirm(true);
            }}
            className="h-11 px-2 text-sm text-muted"
          >
            {confirm ? "Yes, remove it" : "Remove"}
          </button>
        </div>
      </div>
    </article>
  );
}
