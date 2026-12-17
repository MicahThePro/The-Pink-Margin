import { clsx } from "clsx";
import { useState } from "react";
import type { Piece } from "@/lib/piece";
import type { Draft } from "@/lib/place";
import type { Review } from "@/lib/reviews";
import { ScorePicker } from "@/components/score-picker";

const fieldClass =
  "mt-1 w-full resize-none rounded-lg border border-line bg-card px-3 py-1.5 text-base leading-5 text-ink placeholder:text-muted";

export function CritiqueForm({
  piece,
  draft,
  busy,
  notice,
  onFile,
  onSkip,
  onPrevious,
  canGoBack,
  onDraft,
  className,
}: {
  piece: Piece;
  draft: Draft;
  busy: boolean;
  notice: string | null;
  onFile: (review: Review) => void;
  onSkip: () => void;
  onPrevious: () => void;
  canGoBack: boolean;
  onDraft: (draft: Draft) => void;
  className?: string;
}) {
  const [score, setScore] = useState<number | null>(draft.score);
  const [like, setLike] = useState(draft.like);
  const [dislike, setDislike] = useState(draft.dislike);
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);

  const notesDirty = like.trim().length > 0 || dislike.trim().length > 0;

  function file() {
    const liked = like.trim();
    const disliked = dislike.trim();
    if (liked.length === 0 || disliked.length === 0) {
      setError("Say what you like and what you don't. The score can stay blank.");
      return;
    }
    if (liked.length > 400 || disliked.length > 400) {
      setError("Keep each note under 400 characters.");
      return;
    }
    setError(null);
    onFile({
      id: crypto.randomUUID(),
      postId: piece.postId,
      imageUrl: piece.imageUrl,
      artist: piece.artist,
      boardUrl: piece.boardUrl,
      sourceName: piece.sourceName,
      originLabel: piece.originLabel,
      originUrl: piece.originUrl,
      score,
      like: liked,
      dislike: disliked,
      savedAt: Date.now(),
    });
  }

  function skip() {
    if (notesDirty && !armed) {
      setArmed(true);
      return;
    }
    onSkip();
  }

  return (
    <form
      className={clsx("flex shrink-0 flex-col gap-2", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) file();
      }}
    >
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={busy || !canGoBack}
          className="h-11 flex-1 rounded-lg border border-line bg-card px-3 text-sm font-medium text-ink disabled:opacity-50"
        >
          Previous one
        </button>
        <button
          type="button"
          onClick={skip}
          disabled={busy}
          className="h-11 flex-1 rounded-lg border border-line bg-card px-3 text-sm font-medium text-ink disabled:opacity-50"
        >
          {busy ? "Hang on…" : armed ? "Drop these notes" : "Next one"}
        </button>
      </div>
      {armed && (
        <p className="text-xs leading-5 text-muted">Next one drops what you wrote.</p>
      )}
      <ScorePicker
        score={score}
        onChange={(next) => {
          setScore(next);
          onDraft({ score: next, like, dislike });
        }}
      />
      <label className="block">
        <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
          I like
          <span className="tabular-nums text-xs text-muted">{like.trim().length}/400</span>
        </span>
        <textarea
          value={like}
          maxLength={400}
          rows={2}
          autoComplete="off"
          placeholder="the ribbon, the light"
          className={fieldClass}
          onChange={(event) => {
            const next = event.target.value;
            setLike(next);
            onDraft({ score, like: next, dislike });
          }}
        />
      </label>
      <label className="block">
        <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
          I don't like
          <span className="tabular-nums text-xs text-muted">{dislike.trim().length}/400</span>
        </span>
        <textarea
          value={dislike}
          maxLength={400}
          rows={2}
          autoComplete="off"
          placeholder="the hands, the background"
          className={fieldClass}
          onChange={(event) => {
            const next = event.target.value;
            setDislike(next);
            onDraft({ score, like, dislike: next });
          }}
        />
      </label>
      {error && <p className="text-sm text-stamp">{error}</p>}
      {notice && (
        <p role="status" className="text-sm font-medium text-stamp">
          {notice}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="h-11 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp disabled:opacity-50"
      >
        {busy ? "Hang on…" : "Save to the shelf"}
      </button>
    </form>
  );
}
