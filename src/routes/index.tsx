import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CritiqueForm } from "@/components/critique-form";
import { PieceFrame } from "@/components/piece-frame";
import { SiteHeader } from "@/components/site-header";
import type { Piece } from "@/lib/piece";
import { pullPiece } from "@/lib/pull-piece";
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
      const next = await pullPiece();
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
    pullPiece()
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
    <div className="min-h-dvh bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 pb-24 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:items-start">
        <section className="min-w-0">
          {!piece && (
            <div className="border border-line bg-card p-2 sm:p-3">
              <div className="stage flex items-center justify-center bg-paper-deep px-6 text-center">
                <p className="text-sm text-muted">
                  {error ? error : "Pulling one piece…"}
                </p>
              </div>
            </div>
          )}
          {piece && !broken && (
            <PieceFrame key={piece.postId} piece={piece} onBroken={() => setBroken(true)} />
          )}
          {piece && broken && (
            <div className="border border-line bg-card p-2 sm:p-3">
              <div className="stage flex flex-col items-center justify-center gap-4 bg-paper-deep px-6 text-center">
                <p className="max-w-sm text-sm text-muted">
                  This file wouldn't load. Pull another piece.
                </p>
                <button
                  type="button"
                  onClick={() => void loadNext(true)}
                  disabled={loading}
                  className="h-12 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp disabled:opacity-50"
                >
                  Another piece
                </button>
              </div>
            </div>
          )}
          {error && piece && (
            <p className="mt-3 text-sm text-stamp" role="alert">
              {error}
            </p>
          )}
          {!piece && error && (
            <button
              type="button"
              onClick={() => void loadNext(true)}
              className="mt-4 h-12 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp"
            >
              Try again
            </button>
          )}
        </section>
        <section className="min-w-0 lg:pt-3">
          {piece && !broken ? (
            <CritiqueForm
              key={piece.postId}
              piece={piece}
              busy={loading}
              notice={notice}
              onFile={onFile}
              onSkip={() => void loadNext(true)}
            />
          ) : (
            <p className="text-sm leading-6 text-muted">
              Score it out of ten, then say what you like and what you don't. The note is filed
              on the shelf, separate from the piece.
            </p>
          )}
          <p className="mt-6 text-sm leading-6 text-muted">
            Notes stay on this device. Explicit pieces are skipped. When the artist posted the
            original on Pixiv, DeviantArt, X, or somewhere else, that link sits under the image.
          </p>
        </section>
      </main>
    </div>
  );
}
