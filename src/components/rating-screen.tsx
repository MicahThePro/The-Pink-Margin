import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ScorePicker } from "@/components/score-picker";
import { fanartLabel, type CharacterId } from "@/lib/character";
import { shelfPath } from "@/lib/character-path";
import { imageSrc } from "@/lib/image-src";
import { artistLabel, type Piece } from "@/lib/piece";
import type { Draft } from "@/lib/place";
import type { Review } from "@/lib/reviews";
import { useReviews } from "@/lib/reviews";

const fieldClass =
  "mt-1 w-full resize-none rounded-lg border border-line bg-card px-3 py-2 text-base leading-5 text-ink placeholder:text-muted";

export function RatingScreen({
  piece,
  character,
  draft,
  notice,
  active,
  onDraft,
  onFile,
  onBack,
}: {
  piece: Piece | null;
  character: CharacterId;
  draft: Draft;
  notice: string | null;
  active: boolean;
  onDraft: (draft: Draft) => void;
  onFile: (review: Review) => void;
  onBack: () => void;
}) {
  const reviews = useReviews();
  const backRef = useRef<HTMLButtonElement>(null);
  const filed = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const pieceKey = piece ? `${piece.sourceName}:${piece.postId}` : "";

  useEffect(() => {
    if (active) backRef.current?.focus({ preventScroll: true });
  }, [active]);

  useEffect(() => {
    setError(null);
    filed.current = false;
  }, [pieceKey]);

  function file() {
    if (!piece || filed.current) return;
    const liked = draft.like.trim();
    const disliked = draft.dislike.trim();
    if (liked.length === 0 || disliked.length === 0) {
      setError("Say what you like and what you don't. The score can stay blank.");
      return;
    }
    if (liked.length > 400 || disliked.length > 400) {
      setError("Keep each note under 400 characters.");
      return;
    }
    setError(null);
    filed.current = true;
    onFile({
      id: crypto.randomUUID(),
      postId: piece.postId,
      imageUrl: piece.imageUrl,
      artist: piece.artist,
      boardUrl: piece.boardUrl,
      sourceName: piece.sourceName,
      originLabel: piece.originLabel,
      originUrl: piece.originUrl,
      score: draft.score,
      like: liked,
      dislike: disliked,
      savedAt: Date.now(),
      character,
    });
  }

  const name = piece ? artistLabel(piece.artist) : "";

  return (
    <div className="flex h-full min-h-0 flex-col bg-paper text-ink">
      <div className="feed-safe-top flex items-center justify-between gap-3 px-4">
        <button
          ref={backRef}
          type="button"
          onClick={onBack}
          className="h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          Back
        </button>
        <Link
          to={shelfPath(character)}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          Shelf
          <span className="tabular-nums text-muted">{reviews.length}</span>
        </Link>
      </div>
      <div className="mx-auto mt-3 flex h-52 w-full max-w-lg items-center justify-center px-4">
        {piece && (
          <img
            src={imageSrc(piece.imageUrl)}
            alt={name === "No name" ? fanartLabel(character) : `${fanartLabel(character)} by ${name}`}
            referrerPolicy="no-referrer"
            decoding="async"
            draggable={false}
            className="max-h-52 max-w-full object-contain"
          />
        )}
      </div>
      <form
        data-feed-scroll
        className="feed-scroll mx-auto mt-4 flex min-h-0 w-full max-w-lg flex-1 flex-col gap-3 overflow-y-auto px-4 pb-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (active) file();
        }}
      >
        <ScorePicker
          score={draft.score}
          onChange={(score) => onDraft({ ...draft, score })}
        />
        <label className="block">
          <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
            I like
            <span className="tabular-nums text-xs text-muted">{draft.like.trim().length}/400</span>
          </span>
          <textarea
            value={draft.like}
            maxLength={400}
            rows={3}
            autoComplete="off"
            placeholder="the ribbon, the light"
            className={fieldClass}
            onChange={(event) => onDraft({ ...draft, like: event.target.value })}
          />
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
            I don't like
            <span className="tabular-nums text-xs text-muted">{draft.dislike.trim().length}/400</span>
          </span>
          <textarea
            value={draft.dislike}
            maxLength={400}
            rows={3}
            autoComplete="off"
            placeholder="the hands, the background"
            className={fieldClass}
            onChange={(event) => onDraft({ ...draft, dislike: event.target.value })}
          />
        </label>
        {error && <p className="text-sm text-stamp">{error}</p>}
        {notice && (
          <p role="status" className="text-sm font-medium text-stamp">
            {notice}
          </p>
        )}
        <button type="submit" className="h-11 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp">
          Save to the shelf
        </button>
      </form>
    </div>
  );
}
