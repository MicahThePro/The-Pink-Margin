import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import { CritiqueForm } from "@/components/critique-form";
import { PieceFrame } from "@/components/piece-frame";
import { SiteHeader } from "@/components/site-header";
import type { Piece } from "@/lib/piece";
import { fetchNextPiece, PIECE_ERROR, pieceError } from "@/lib/fetch-piece";
import { addReview, type Review } from "@/lib/reviews";

export const Route = createFileRoute("/")({
  component: Desk,
});

const IMAGE_TRIES = 4;
const NOTHING_TO_SHOW = "Couldn't get a picture. Try again.";

function Desk() {
  const [piece, setPiece] = useState<Piece | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const imageTries = useRef(0);
  const swapLock = useRef(false);
  const pieceId = useRef<number | null>(null);
  pieceId.current = piece?.postId ?? null;

  async function loadNext(clearsNotice: boolean) {
    setLoading(true);
    setError(null);
    if (clearsNotice) setNotice(null);
    try {
      const next = await fetchNextPiece();
      setPiece(next);
    } catch (err) {
      setError(pieceError(err instanceof Error ? err.message : PIECE_ERROR));
    } finally {
      setLoading(false);
    }
  }

  function onImageReady() {
    imageTries.current = 0;
  }

  async function onImageBroken() {
    if (swapLock.current) return;
    swapLock.current = true;
    imageTries.current += 1;
    if (imageTries.current >= IMAGE_TRIES) {
      swapLock.current = false;
      setPiece(null);
      setLoading(false);
      setError(NOTHING_TO_SHOW);
      return;
    }

    const failedId = pieceId.current;
    setLoading(true);
    setError(null);
    try {
      let next: Piece | null = null;
      for (let pull = 0; pull < 3; pull++) {
        const candidate = await fetchNextPiece();
        if (candidate.postId !== failedId) {
          next = candidate;
          break;
        }
      }
      if (!next) {
        setPiece(null);
        setError(NOTHING_TO_SHOW);
        return;
      }
      setPiece(next);
    } catch (err) {
      setPiece(null);
      setError(pieceError(err instanceof Error ? err.message : NOTHING_TO_SHOW));
    } finally {
      swapLock.current = false;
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
          setError(pieceError(err instanceof Error ? err.message : PIECE_ERROR));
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
    setNotice("On the shelf.");
    void loadNext(false);
  }

  return (
    <div className="bg-paper text-ink">
      <div className="mx-auto flex w-full max-w-sm flex-col lg:h-dvh lg:max-w-none">
        <SiteHeader bleed />
        <main className="desk flex flex-col gap-2 px-3 pt-2 pb-16 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-start lg:justify-center lg:gap-8 lg:px-8 lg:pt-6">
          <div
            className={clsx(
              "flex min-w-0 flex-col gap-2 lg:min-h-0 lg:flex-1",
              piece && "lg:w-auto lg:flex-none",
            )}
          >
            <section className="flex flex-col items-center lg:min-h-0 lg:flex-1 lg:items-stretch">
              {!piece && (
                <div className="flex h-[calc(100dvh-12.75rem)] w-full flex-col border border-line bg-card p-1.5 lg:h-auto lg:min-h-0 lg:flex-1">
                  <div className="stage flex items-center justify-center bg-paper-deep px-4 text-center">
                    <p className="text-sm text-muted">{error ? error : "Getting one…"}</p>
                  </div>
                </div>
              )}
              {piece && (
                <PieceFrame
                  key={piece.postId}
                  piece={piece}
                  onBroken={() => void onImageBroken()}
                  onReady={onImageReady}
                />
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
                onClick={() => {
                  imageTries.current = 0;
                  void loadNext(true);
                }}
                className="h-11 shrink-0 rounded-lg bg-stamp px-5 text-sm font-medium text-on-stamp"
              >
                Try that again
              </button>
            )}
          </div>
          {piece && (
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
