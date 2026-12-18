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
  pieceKey,
  publishFlag,
  publishRejection,
  questionSettled,
  sayBad,
  sayNo,
  sayYes,
} from "@/lib/natsuki-check";
import { EMPTY_DRAFT, readPlace, writePlace, type Draft } from "@/lib/place";
import { publishReview } from "@/lib/publish-review";
import { addReview, isOnShelf, shelfPieces, type Review } from "@/lib/reviews";
import { skipFreshPiece } from "@/lib/skip-fresh";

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
  const back = useRef<{ piece: Piece; draft: Draft }[]>([]);
  const forward = useRef<{ piece: Piece; draft: Draft }[]>([]);
  const seenOnShelf = useRef(new Set<string>());
  const released = useRef(new Set<string>());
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
          if (skipFreshPiece(candidate, shelfPieces(), scoredKeys(), released.current)) continue;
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

  function rememberShelf() {
    const now = new Set(shelfPieces().map((item) => pieceKey(item)));
    for (const key of seenOnShelf.current) {
      if (!now.has(key)) released.current.add(key);
    }
    for (const key of now) {
      seenOnShelf.current.add(key);
      released.current.delete(key);
    }
  }

  function scoredKeys(): Set<string> {
    rememberShelf();
    const keys = new Set<string>();
    const add = (item: Piece | null, itemDraft: Draft | null) => {
      if (!item || !itemDraft || itemDraft.score === null) return;
      keys.add(pieceKey(item));
    };
    add(pieceRef.current, draftRef.current);
    for (const visit of back.current) add(visit.piece, visit.draft);
    for (const visit of forward.current) add(visit.piece, visit.draft);
    return keys;
  }

  function adopt(next: Piece, nextDraft: Draft) {
    setPiece(next);
    setDraft(nextDraft);
  }

  function snapshot() {
    const current = pieceRef.current;
    if (!current || isRejected(current)) return null;
    return { piece: current, draft: { ...draftRef.current } };
  }

  function land(visit: { piece: Piece; draft: Draft }) {
    adopt(visit.piece, visit.draft);
    setNotice(isOnShelf(visit.piece) ? "On the shelf." : null);
  }

  function popForward() {
    while (forward.current.length > 0) {
      const next = forward.current.pop();
      if (next && !isRejected(next.piece)) return next;
    }
    return null;
  }

  function onPrevious() {
    const current = snapshot();
    while (back.current.length > 0) {
      const prev = back.current.pop();
      if (!prev || isRejected(prev.piece)) continue;
      if (current) forward.current.push(current);
      setCanGoBack(back.current.length > 0);
      land(prev);
      return;
    }
    setCanGoBack(false);
  }

  async function loadNext() {
    const current = snapshot();
    const ahead = popForward();
    if (ahead) {
      if (current) {
        back.current.push(current);
        setCanGoBack(true);
      }
      land(ahead);
      return;
    }
    setLoading(true);
    const next = await takePiece(pieceId.current, () => !alive.current);
    if (next) {
      if (current) {
        back.current.push(current);
        setCanGoBack(true);
      }
      adopt(next, EMPTY_DRAFT);
      setNotice(isOnShelf(next) ? "On the shelf." : null);
    }
    setLoading(false);
  }

  async function movePast(current: Piece) {
    back.current = back.current.filter((visit) => !isRejected(visit.piece));
    forward.current = forward.current.filter((visit) => !isRejected(visit.piece));
    setCanGoBack(back.current.length > 0);
    if (forward.current.length > 0) {
      await loadNext();
      return;
    }
    swapLock.current = true;
    setPiece(null);
    setDraft(EMPTY_DRAFT);
    setNotice(null);
    setLoading(true);
    const next = await takePiece(current.postId, () => !alive.current);
    if (next) {
      adopt(next, EMPTY_DRAFT);
      setNotice(isOnShelf(next) ? "On the shelf." : null);
    }
    setLoading(false);
    swapLock.current = false;
  }

  async function onNotNatsuki() {
    if (!piece || swapLock.current) return;
    const current = piece;
    sayNo(current);
    await publishRejection(current);
    await movePast(current);
  }

  async function onNotOkay() {
    if (!piece || swapLock.current) return;
    const current = piece;
    sayBad(current);
    await publishFlag(current);
    await movePast(current);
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
        setNotice(isOnShelf(saved.piece) ? "On the shelf." : null);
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
    void publishReview(review);
    void loadNext();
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
                  onFlag={() => void onNotOkay()}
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
              onSkip={() => void loadNext()}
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
