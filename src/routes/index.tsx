import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";
import { CritiqueForm } from "@/components/critique-form";
import { PieceFrame } from "@/components/piece-frame";
import { SiteHeader } from "@/components/site-header";
import type { Piece } from "@/lib/piece";
import { fetchNextPiece } from "@/lib/fetch-piece";
import {
  hiddenForEveryone,
  isRejected,
  publishRejection,
  questionSettled,
  sayNo,
  sayYes,
} from "@/lib/natsuki-check";
import { EMPTY_DRAFT, readPlace, writePlace, type Draft } from "@/lib/place";
import { addReview, type Review } from "@/lib/reviews";

export const Route = createFileRoute("/")({
  component: Desk,
});

const ROUND = 24;

function Desk() {
  const [piece, setPiece] = useState<Piece | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const swapLock = useRef(false);
  const search = useRef(0);
  const alive = useRef(true);
  const [canGoBack, setCanGoBack] = useState(false);
  const trail = useRef<{ piece: Piece; draft: Draft }[]>([]);
  const pieceRef = useRef<Piece | null>(null);
  const pieceId = useRef<number | null>(null);
  const draftRef = useRef(draft);
  pieceRef.current = piece;
  pieceId.current = piece?.postId ?? null;
  draftRef.current = draft;

  async function takePiece(avoid: number | null, stopped: () => boolean): Promise<Piece | null> {
    let skip = avoid;
    while (!stopped()) {
      for (let tried = 0; tried < ROUND; tried++) {
        if (stopped()) return null;
        try {
          const candidate = await fetchNextPiece();
          if (stopped()) return null;
          if (isRejected(candidate) || (skip !== null && candidate.postId === skip)) continue;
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

  function adopt(next: Piece, nextDraft: Draft) {
    setPiece(next);
    setDraft(nextDraft);
  }

  function rememberVisit() {
    const current = pieceRef.current;
    if (!current || isRejected(current)) return;
    trail.current.push({ piece: current, draft: { ...draftRef.current } });
    setCanGoBack(true);
  }

  function onPrevious() {
    while (trail.current.length > 0) {
      const prev = trail.current.pop();
      setCanGoBack(trail.current.length > 0);
      if (!prev || isRejected(prev.piece)) continue;
      adopt(prev.piece, prev.draft);
      return;
    }
    setCanGoBack(false);
  }

  async function loadNext(clearsNotice: boolean) {
    setLoading(true);
    if (clearsNotice) setNotice(null);
    const next = await takePiece(pieceId.current, () => !alive.current);
    if (next) {
      rememberVisit();
      adopt(next, EMPTY_DRAFT);
    }
    setLoading(false);
  }

  async function onNotNatsuki() {
    if (!piece || swapLock.current) return;
    sayNo(piece);
    await publishRejection(piece);
    swapLock.current = true;
    const kept = draftRef.current;
    const failedId = piece.postId;
    setPiece(null);
    setLoading(true);
    const next = await takePiece(failedId, () => !alive.current);
    if (next) adopt(next, kept);
    setLoading(false);
    swapLock.current = false;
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
    if (next) adopt(next, EMPTY_DRAFT);
    setLoading(false);
    swapLock.current = false;
  }

  useEffect(() => {
    if (!piece) return;
    writePlace({ piece, draft });
  }, [piece, draft]);

  useEffect(() => {
    alive.current = true;
    let cancel = false;
    const saved = readPlace();
    const kept = saved?.draft ?? EMPTY_DRAFT;
    void (async () => {
      if (saved && !isRejected(saved.piece) && !(await hiddenForEveryone(saved.piece))) {
        if (cancel) return;
        adopt(saved.piece, saved.draft);
        setLoading(false);
        return;
      }
      const next = await takePiece(saved?.piece.postId ?? null, () => cancel);
      if (cancel) return;
      if (next) adopt(next, kept);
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
                  key={`${piece.sourceName}:${piece.postId}`}
                  piece={piece}
                  ask={!questionSettled(piece)}
                  onBroken={() => void onImageBroken()}
                  onReady={onImageReady}
                  onYes={() => sayYes(piece)}
                  onNo={() => void onNotNatsuki()}
                />
              )}
            </section>
          </div>
          {piece && (
            <CritiqueForm
              key={`${piece.sourceName}:${piece.postId}`}
              piece={piece}
              draft={draft}
              busy={loading}
              notice={notice}
              onFile={onFile}
              onSkip={() => void loadNext(true)}
              onPrevious={onPrevious}
              canGoBack={canGoBack}
              onDraft={setDraft}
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
