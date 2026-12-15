import { clsx } from "clsx";
import { useState } from "react";
import type { Piece } from "@/lib/piece";
import type { Review } from "@/lib/reviews";
import { ScorePicker } from "@/components/score-picker";

const fieldClass =
  "mt-2 w-full resize-y rounded-lg border border-line bg-card px-3 py-3 text-base text-ink placeholder:text-muted";

export function CritiqueForm({
  piece,
  busy,
  notice,
  onFile,
  onSkip,
}: {
  piece: Piece;
  busy: boolean;
  notice: string | null;
  onFile: (review: Review) => void;
  onSkip: () => void;
}) {
  const [score, setScore] = useState<number | null>(null);
  const [like, setLike] = useState("");
  const [dislike, setDislike] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);

  const dirty = score !== null || like.trim().length > 0 || dislike.trim().length > 0;

  function file() {
    const liked = like.trim();
    const disliked = dislike.trim();
    if (score === null || liked.length === 0 || disliked.length === 0) {
      setError("Give it a score, then write what you like and what you dislike.");
      return;
    }
    if (liked.length > 400 || disliked.length > 400) {
      setError("Keep each note to 400 characters.");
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
    if (dirty && !armed) {
      setArmed(true);
      return;
    }
    onSkip();
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) file();
      }}
    >
      {notice && (
        <p role="status" className="text-sm font-medium text-stamp">
          {notice}
        </p>
      )}
      <ScorePicker score={score} onChange={setScore} />
      <label className="block">
        <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
          What I like
          <span className="tabular-nums text-muted">{like.trim().length}/400</span>
        </span>
        <textarea
          value={like}
          maxLength={400}
          rows={4}
          autoComplete="off"
          placeholder="The ribbon, the light, the way the cupcake is drawn"
          className={fieldClass}
          onChange={(event) => setLike(event.target.value)}
        />
      </label>
      <label className="block">
        <span className="flex items-baseline justify-between gap-3 text-sm font-medium">
          What I dislike
          <span className="tabular-nums text-muted">{dislike.trim().length}/400</span>
        </span>
        <textarea
          value={dislike}
          maxLength={400}
          rows={4}
          autoComplete="off"
          placeholder="The hands, the background, the expression"
          className={fieldClass}
          onChange={(event) => setDislike(event.target.value)}
        />
      </label>
      {error && <p className="text-sm text-stamp">{error}</p>}
      {armed && (
        <p className="text-sm text-muted">These notes won't be filed if you pull another piece.</p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={skip}
          disabled={busy}
          className="h-12 rounded-lg border border-line bg-card px-4 text-sm font-medium text-ink disabled:opacity-50"
        >
          {armed ? "Discard and pull another" : "Another piece"}
        </button>
        <button
          type="submit"
          disabled={busy}
          className={clsx(
            "h-12 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp disabled:opacity-50",
          )}
        >
          {busy ? "Pulling…" : "File on the shelf"}
        </button>
      </div>
    </form>
  );
}
