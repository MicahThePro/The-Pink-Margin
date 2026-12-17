import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import { CritiqueForm } from "@/components/critique-form";
import { PieceFrame } from "@/components/piece-frame";
import { SiteHeader } from "@/components/site-header";
import type { Piece } from "@/lib/piece";
import { fetchNextPiece } from "@/lib/fetch-piece";
import { addReview, type Review } from "@/lib/reviews";

export const Route = createFileRoute("/")({
  component: Desk,
});

const ROUND = 24;

function Desk() {
  const [piece, setPiece] = useState<Piece | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const swapLock = useRef(false);
  const search = useRef(0);
  const alive = useRef(true);
  const pieceId = useRef<number | null>(null);
  pieceId.current = piece?.postId ?? null;

  async function takePiece(avoid: number | null, stopped: () => boolean): Promise<Piece | null> {
    let skip = avoid;
    while (!stopped()) {
      for (let tried = 0; tried < ROUND; tried++) {
        if (stopped()) return null;
        try {
          const candidate = await fetchNextPiece();
          if (stopped()) return null;
          if (skip !== null && candidate.postId === skip) continue;
          return candidate;
        } catch {
          // Unusable response. The next try is the same as this one.
        }
      }
      skip = null;
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    return null;
  }

  async function loadNext(clearsNotice: boolean) {
    setLoading(true);
    if (clearsNotice) setNotice(null);
    const next = await takePiece(pieceId.current, () => !alive.current);
    if (next) setPiece(next);
    setLoading(false);
  }

  function onImageReady() {
    search.current += 1;
    swapLock.current = false;
    setLoading(false);
  }

  async function onImageBroken() {
    if (swapLock.current) return;
    swapLock.current = true;
    const token = ++search.current;
    const failedId = pieceId.current;
    setLoading(true);
    const next = await takePiece(failedId, () => !alive.current || search.current !== token);
    if (search.current !== token) {
      swapLock.current = false;
      return;
    }
    if (next) setPiece(next);
    setLoading(false);
    swapLock.current = false;
  }

  useEffect(() => {
    alive.current = true;
    let cancel = false;
    void (async () => {
      const next = await takePiece(null, () => cancel);
      if (cancel) return;
      if (next) setPiece(next);
      setLoading(false);
    })();
    return () => {
      cancel = true;
      alive.current = false;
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
                    <p className="text-sm text-muted">Getting one…</p>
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
