import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { useEffect, useState } from "react";
import { CritiqueForm } from "@/components/critique-form";
import { PieceFrame } from "@/components/piece-frame";
import { SiteHeader } from "@/components/site-header";
import type { Piece } from "@/lib/piece";
import { fetchNextPiece } from "@/lib/fetch-piece";
import { addReview, type Review } from "@/lib/reviews";

export const Route = createFileRoute("/")({
  component: Desk,
});

function Desk() {
  const [piece, setPiece] = useState<Piece | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  async function loadNext(clearsNotice: boolean) {
    setLoading(true);
    setError(null);
    if (clearsNotice) setNotice(null);
    try {
      const next = await fetchNextPiece();
      setPiece(next);
      setBroken(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The art index didn't answer. Try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancel = false;
    fetchNextPiece()
      .then((next) => {
        if (!cancel) setPiece(next);
      })
      .catch((err: unknown) => {
        if (!cancel) {
          setError(err instanceof Error ? err.message : "The art index didn't answer. Try again.");
        }
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, []);

  function onFile(review: Review) {
    addReview(review);
    setNotice("Filed on the shelf.");
    void loadNext(false);
  }

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto flex h-dvh w-full max-w-sm flex-col lg:max-w-none">
        <SiteHeader bleed />
        <main className="desk flex min-h-0 flex-1 flex-col gap-2 px-3 pt-2 pb-16 lg:flex-row lg:items-start lg:justify-center lg:gap-8 lg:px-8 lg:pt-6">
          <div
            className={clsx(
              "flex min-h-0 min-w-0 flex-1 flex-col gap-2",
              piece && !broken && "lg:w-auto lg:flex-none",
            )}
          >
            <section className="flex min-h-0 flex-1 flex-col">
              {!piece && (
                <div className="flex min-h-0 flex-1 flex-col border border-line bg-card p-1.5">
                  <div className="stage flex items-center justify-center bg-paper-deep px-4 text-center">
                    <p className="text-sm text-muted">{error ? error : "Pulling one piece…"}</p>
                  </div>
                </div>
              )}
              {piece && !broken && (
                <PieceFrame key={piece.postId} piece={piece} onBroken={() => setBroken(true)} />
              )}
              {piece && broken && (
                <div className="flex min-h-0 flex-1 flex-col border border-line bg-card p-1.5">
                  <div className="stage flex flex-col items-center justify-center gap-3 bg-paper-deep px-4 text-center">
                    <p className="max-w-xs text-sm text-muted">
                      This file wouldn't load. Pull another piece.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadNext(true)}
                      disabled={loading}
                      className="h-11 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp disabled:opacity-50"
                    >
                      Another piece
                    </button>
                  </div>
                </div>
              )}
            </section>
            {error && piece && (
              <p className="text-sm text-stamp" role="alert">
                {error}
              </p>
            )}
            {!piece && error && (
              <button
                type="button"
                onClick={() => void loadNext(true)}
                className="h-11 shrink-0 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp"
              >
                Try again
              </button>
            )}
          </div>
          {piece && !broken && (
            <CritiqueForm
              key={piece.postId}
              piece={piece}
              busy={loading}
              notice={notice}
              onFile={onFile}
              onSkip={() => void loadNext(true)}
              className={clsx(
                "lg:max-h-full lg:w-96 lg:self-start lg:overflow-y-auto",
                "lg:border lg:border-line lg:bg-card lg:p-4",
              )}
            />
          )}
        </main>
      </div>
    </div>
  );
}
