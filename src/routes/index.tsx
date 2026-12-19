import { createFileRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { ExternalLink } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CharacterChoice } from "@/components/character-choice";
import { PictureChecks } from "@/components/picture-checks";
import { RatingScreen } from "@/components/rating-screen";
import { SiteHeader, SWITCH_KEY } from "@/components/site-header";
import { fanartLabel, type CharacterId } from "@/lib/character";
import { useChosen, writeChosen } from "@/lib/chosen-character";
import {
  axisLock,
  horizontalCommit,
  panLift,
  verticalCommit,
  wheelDirection,
} from "@/lib/feed-gesture";
import { useFeedLock } from "@/lib/feed-lock";
import { trailAccept, trailBack, trailForward, trailHide, type Marked, type Trail } from "@/lib/feed-trail";
import { fetchNextPiece } from "@/lib/fetch-piece";
import { imageSrc } from "@/lib/image-src";
import {
  hiddenForEveryone,
  isRejected,
  pieceKey,
  publishFlag,
  publishRejection,
  sayBad,
  sayNo,
  sayYes,
} from "@/lib/natsuki-check";
import { artistLabel, type Piece } from "@/lib/piece";
import { EMPTY_DRAFT, readPlace, writePlace, type Draft } from "@/lib/place";
import { publishReview } from "@/lib/publish-review";
import { addReview, isOnShelf, shelfPieces, type Review } from "@/lib/reviews";
import { skipFreshPiece } from "@/lib/skip-fresh";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const chosen = useChosen();
  const [ready, setReady] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SWITCH_KEY) === "1") {
        window.sessionStorage.removeItem(SWITCH_KEY);
        setPicking(true);
      }
    } catch {
      // Stay on the current feed if this visit cannot remember the switch.
    }
    setReady(true);
  }, []);

  if (!ready) return <div className="min-h-dvh bg-paper" />;
  if (!chosen || picking) {
    return (
      <CharacterChoice
        onPick={(character) => {
          writeChosen(character);
          setPicking(false);
        }}
      />
    );
  }
  return <Desk key={chosen} character={chosen} onSwitch={() => setPicking(true)} />;
}

const ROUND = 24;

type Visit = { piece: Piece; draft: Draft };

function mark(visit: Visit | null, character: CharacterId): Marked<Visit> | null {
  if (!visit) return null;
  return {
    item: { piece: visit.piece, draft: { ...visit.draft } },
    rejected: isRejected(visit.piece, character),
  };
}

function marks(visits: Visit[], character: CharacterId): Marked<Visit>[] {
  return visits.map((visit) => mark(visit, character)!);
}

function GettingLine() {
  return (
    <p className="absolute inset-0 z-[1] flex items-center justify-center px-6 text-center text-sm text-ink">
      <span className="rounded-full bg-card px-4 py-2">Getting one…</span>
    </p>
  );
}

function FillPicture({
  piece,
  character,
  live = false,
  onPainted,
  onBroken,
}: {
  piece: Piece;
  character: CharacterId;
  live?: boolean;
  onPainted?: () => void;
  onBroken?: () => void;
}) {
  const [painted, setPainted] = useState(false);
  const brokenRef = useRef(onBroken);
  const paintedRef = useRef(onPainted);
  brokenRef.current = onBroken;
  paintedRef.current = onPainted;

  useEffect(() => {
    if (!live || painted) return;
    const timer = window.setTimeout(() => brokenRef.current?.(), 20000);
    return () => window.clearTimeout(timer);
  }, [live, painted, piece.imageUrl]);

  function markPainted(node: HTMLImageElement) {
    const finish = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setPainted(true);
          paintedRef.current?.();
        });
      });
    };
    if (typeof node.decode === "function") {
      void node.decode().then(finish).catch(finish);
      return;
    }
    finish();
  }

  const name = artistLabel(piece.artist);
  const src = imageSrc(piece.imageUrl);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        decoding="async"
        draggable={false}
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />
      {!painted && <GettingLine />}
      <img
        src={src}
        alt={name === "No name" ? fanartLabel(character) : `${fanartLabel(character)} by ${name}`}
        referrerPolicy="no-referrer"
        decoding="async"
        draggable={false}
        ref={(node) => {
          if (node?.complete && node.naturalWidth > 0) markPainted(node);
        }}
        onLoad={(event) => markPainted(event.currentTarget)}
        onError={() => {
          if (live) onBroken?.();
        }}
        className={clsx(
          "absolute inset-0 h-full w-full object-contain",
          painted ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}

function Desk({ character, onSwitch }: { character: CharacterId; onSwitch: () => void }) {
  const [piece, setPiece] = useState<Piece | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [trailTick, setTrailTick] = useState(0);
  const [canGoBack, setCanGoBack] = useState(false);
  const [waitingNext, setWaitingNext] = useState(false);
  const [incoming, setIncoming] = useState<Piece | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const liftRef = useRef(0);
  const shiftRef = useRef(0);
  const openRef = useRef(false);
  const pendingRef = useRef<"next" | "prev" | null>(null);
  const holdBlank = useRef(false);
  const waitingRef = useRef(false);
  const incomingRef = useRef<Piece | null>(null);
  const slideDone = useRef(false);
  const paintedKeys = useRef(new Set<string>());
  const snapHome = useRef(false);
  const fallback = useRef(0);
  const wheelLock = useRef(0);
  const swapLock = useRef(false);
  const flight = useRef(0);
  const alive = useRef(true);
  const back = useRef<Visit[]>([]);
  const forward = useRef<Visit[]>([]);
  const seenOnShelf = useRef(new Set<string>());
  const released = useRef(new Set<string>());
  const pieceRef = useRef<Piece | null>(null);
  const pieceId = useRef<number | null>(null);
  const draftRef = useRef(draft);
  pieceRef.current = piece;
  pieceId.current = piece?.postId ?? null;
  draftRef.current = draft;
  openRef.current = open;

  useFeedLock();

  function paintLift(y: number, anim: boolean) {
    liftRef.current = y;
    const el = stackRef.current;
    if (!el) return;
    el.style.transition = anim ? "transform 280ms ease-out" : "none";
    el.style.transform = `translate3d(0, ${y}px, 0)`;
  }

  function paintShift(x: number, anim: boolean) {
    shiftRef.current = x;
    const el = trackRef.current;
    if (!el) return;
    el.style.transition = anim ? "transform 260ms ease-out" : "none";
    el.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  function currentVisit(): Visit | null {
    if (!pieceRef.current) return null;
    return { piece: pieceRef.current, draft: { ...draftRef.current } };
  }

  function readTrail(): Trail<Visit> {
    return {
      back: marks(back.current, character),
      forward: marks(forward.current, character),
      current: mark(currentVisit(), character),
    };
  }

  function writeTrail(trail: Trail<Visit>) {
    back.current = trail.back.map((item) => item.item);
    forward.current = trail.forward.map((item) => item.item);
    setCanGoBack(back.current.some((visit) => !isRejected(visit.piece, character)));
    setTrailTick((tick) => tick + 1);
  }

  function land(visit: Visit) {
    setPiece(visit.piece);
    setDraft(visit.draft);
    setNotice(isOnShelf(visit.piece) ? "On the shelf." : null);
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

  async function takePiece(avoid: number | null, stopped: () => boolean): Promise<Piece | null> {
    let skip = avoid;
    while (!stopped()) {
      for (let tried = 0; tried < ROUND; tried++) {
        if (stopped()) return null;
        try {
          const candidate = await fetchNextPiece(character);
          if (stopped()) return null;
          if (isRejected(candidate, character) || (skip !== null && candidate.postId === skip)) continue;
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

  function openRating() {
    if (!pieceRef.current || openRef.current || pendingRef.current || holdBlank.current) return;
    openRef.current = true;
    setOpen(true);
    const width = frameRef.current?.clientWidth || window.innerWidth;
    paintShift(-width, true);
  }

  function closeRating(anim = true) {
    openRef.current = false;
    setOpen(false);
    paintShift(0, anim);
  }

  function settleLift() {
    if (pendingRef.current) return;
    const height = frameRef.current?.clientHeight || window.innerHeight;
    if (holdBlank.current && liftRef.current < -height * 0.5) {
      paintLift(-height, true);
      return;
    }
    paintLift(0, true);
  }

  function settleShift() {
    const width = frameRef.current?.clientWidth || window.innerWidth;
    paintShift(openRef.current ? -width : 0, true);
  }

  function finishPrev() {
    const stepped = trailBack(readTrail());
    if (!stepped.moved || !stepped.current) {
      paintLift(0, true);
      return;
    }
    writeTrail(stepped);
    land(stepped.current.item);
    snapHome.current = true;
  }

  function showWaiting() {
    waitingRef.current = true;
    setWaitingNext(true);
  }

  function clearWaiting() {
    waitingRef.current = false;
    setWaitingNext(false);
  }

  function notePainted(paintedPiece: Piece, live: boolean) {
    const key = `${paintedPiece.sourceName}:${paintedPiece.postId}`;
    paintedKeys.current.add(key);
    if (!live || !waitingRef.current) return;
    const current = pieceRef.current;
    if (!current || `${current.sourceName}:${current.postId}` !== key) return;
    if (incomingRef.current || pendingRef.current === "next" || holdBlank.current) return;
    clearWaiting();
  }

  function acceptIncoming(next: Piece) {
    const accepted = trailAccept(readTrail(), {
      item: { piece: next, draft: { ...EMPTY_DRAFT } },
      rejected: false,
    });
    writeTrail(accepted);
    if (accepted.current) land(accepted.current.item);
    incomingRef.current = null;
    setIncoming(null);
    snapHome.current = true;
  }

  function beginFetch() {
    if (swapLock.current) return;
    holdBlank.current = true;
    swapLock.current = true;
    slideDone.current = false;
    const avoid = pieceId.current;
    const token = ++flight.current;
    void (async () => {
      const next = await takePiece(avoid, () => !alive.current || flight.current !== token);
      if (flight.current !== token) return;
      swapLock.current = false;
      holdBlank.current = false;
      if (!next) {
        clearWaiting();
        paintLift(0, true);
        return;
      }
      incomingRef.current = next;
      setIncoming(next);
      if (slideDone.current) acceptIncoming(next);
    })();
  }

  function finishNext() {
    const stepped = trailForward(readTrail());
    if (!stepped.fetch && stepped.current) {
      writeTrail(stepped);
      land(stepped.current.item);
      snapHome.current = true;
      const key = `${stepped.current.item.piece.sourceName}:${stepped.current.item.piece.postId}`;
      if (paintedKeys.current.has(key)) clearWaiting();
      return;
    }
    slideDone.current = true;
    if (incomingRef.current) {
      acceptIncoming(incomingRef.current);
      return;
    }
    if (!swapLock.current) beginFetch();
  }

  function arm(action: "next" | "prev") {
    window.clearTimeout(fallback.current);
    fallback.current = window.setTimeout(() => {
      if (pendingRef.current !== action) return;
      pendingRef.current = null;
      if (action === "next") finishNext();
      else finishPrev();
    }, 420);
  }

  function requestNext() {
    if (openRef.current || !pieceRef.current || pendingRef.current || swapLock.current) return;
    const ahead = [...forward.current].reverse().find((visit) => !isRejected(visit.piece, character))?.piece ?? null;
    const aheadKey = ahead ? `${ahead.sourceName}:${ahead.postId}` : "";
    if (!ahead || !paintedKeys.current.has(aheadKey)) showWaiting();
    if (!ahead) beginFetch();
    const height = frameRef.current?.clientHeight || window.innerHeight;
    pendingRef.current = "next";
    paintLift(-height, true);
    arm("next");
  }

  function requestPrev() {
    if (openRef.current || pendingRef.current) return;
    if (holdBlank.current) {
      flight.current += 1;
      holdBlank.current = false;
      swapLock.current = false;
      pendingRef.current = null;
      incomingRef.current = null;
      setIncoming(null);
      clearWaiting();
      paintLift(0, true);
      return;
    }
    if (!back.current.some((visit) => !isRejected(visit.piece, character))) {
      paintLift(0, true);
      return;
    }
    const height = frameRef.current?.clientHeight || window.innerHeight;
    pendingRef.current = "prev";
    paintLift(height, true);
    arm("prev");
  }

  async function fetchFresh(avoid: number | null) {
    if (swapLock.current) return;
    swapLock.current = true;
    const token = ++flight.current;
    const next = await takePiece(avoid, () => !alive.current || flight.current !== token);
    swapLock.current = false;
    if (flight.current !== token || !next) return;
    const accepted = trailAccept(
      { back: marks(back.current, character), forward: marks(forward.current, character), current: null },
      { item: { piece: next, draft: { ...EMPTY_DRAFT } }, rejected: false },
    );
    writeTrail(accepted);
    land({ piece: next, draft: { ...EMPTY_DRAFT } });
  }

  async function movePast(current: Piece) {
    const stepped = trailHide(readTrail());
    writeTrail(stepped);
    if (!stepped.fetch && stepped.current) {
      land(stepped.current.item);
      snapHome.current = true;
    } else {
      setPiece(null);
      setDraft(EMPTY_DRAFT);
      setNotice(null);
      paintLift(0, false);
    }
    closeRating(true);
    if (stepped.fetch) await fetchFresh(current.postId);
  }

  async function onNotNatsuki() {
    if (!pieceRef.current || swapLock.current) return;
    const current = pieceRef.current;
    sayNo(current, character);
    await publishRejection(current, character);
    await movePast(current);
  }

  async function onNotOkay() {
    if (!pieceRef.current || swapLock.current) return;
    const current = pieceRef.current;
    sayBad(current, character);
    await publishFlag(current, character);
    await movePast(current);
  }

  function onFile(review: Review) {
    addReview(review);
    setNotice("On the shelf.");
    void publishReview(review);
  }

  useLayoutEffect(() => {
    if (!snapHome.current) return;
    snapHome.current = false;
    paintLift(0, false);
  }, [piece?.sourceName, piece?.postId, trailTick]);

  useEffect(() => {
    if (!piece) return;
    writePlace({ piece, draft }, character);
  }, [piece, draft, character]);

  useEffect(() => {
    alive.current = true;
    let cancel = false;
    const saved = readPlace(character);
    const kept = saved?.draft ?? EMPTY_DRAFT;
    void (async () => {
      if (saved && !isRejected(saved.piece, character) && !(await hiddenForEveryone(saved.piece, character))) {
        if (cancel) return;
        land(saved);
        return;
      }
      const next = await takePiece(saved?.piece.postId ?? null, () => cancel);
      if (cancel) return;
      if (next) land({ piece: next, draft: kept });
    })();
    return () => {
      cancel = true;
      alive.current = false;
    };
  }, [character]);

  useEffect(() => {
    const node = frameRef.current;
    const stack = stackRef.current;
    if (!node || !stack) return;

    const pin = () => {
      if (node.scrollLeft !== 0) node.scrollLeft = 0;
      if (node.scrollTop !== 0) node.scrollTop = 0;
    };
    node.addEventListener("scroll", pin);

    let pointer: {
      id: number;
      x: number;
      y: number;
      axis: "x" | "y" | null;
      scroll: boolean;
      lift: number;
      shift: number;
    } | null = null;
    let swallow = false;

    const onDown = (event: PointerEvent) => {
      swallow = false;
      if (event.button !== 0 || pointer) return;
      pointer = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        axis: null,
        scroll: event.target instanceof Element && Boolean(event.target.closest("[data-feed-scroll]")),
        lift: liftRef.current,
        shift: shiftRef.current,
      };
    };

    const onMove = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      if (!pointer.axis) {
        pointer.axis = axisLock(dx, dy);
        if (!pointer.axis) return;
        if (pointer.axis === "y" && pointer.scroll) {
          pointer = null;
          return;
        }
        node.setPointerCapture(event.pointerId);
      }
      swallow = true;
      if (pointer.axis === "x") {
        const width = node.clientWidth;
        paintShift(Math.max(-width, Math.min(0, pointer.shift + dx)), false);
        return;
      }
      if (openRef.current) return;
      const height = node.clientHeight || window.innerHeight;
      const canPull = back.current.some((visit) => !isRejected(visit.piece, character)) || holdBlank.current;
      paintLift(panLift(pointer.lift, dy, height, canPull), false);
    };

    const onUp = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      const axis = pointer.axis;
      pointer = null;
      if (event.type === "pointercancel") {
        settleLift();
        settleShift();
        return;
      }
      if (axis === "x") {
        const width = node.clientWidth;
        const flicked = horizontalCommit(dx, width, openRef.current);
        const past = shiftRef.current < -width / 2;
        if (!openRef.current && (flicked === "open" || past)) openRating();
        else if (openRef.current && (flicked === "close" || !past)) closeRating();
        else settleShift();
        return;
      }
      if (axis === "y" && !openRef.current) {
        const height = node.clientHeight || window.innerHeight;
        const flicked = verticalCommit(dy, height);
        if (flicked === "next" || liftRef.current < -height * 0.45) requestNext();
        else if (flicked === "prev" || liftRef.current > height * 0.45) requestPrev();
        else settleLift();
      }
    };

    const onClick = (event: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const onWheel = (event: WheelEvent) => {
      if (openRef.current) return;
      event.preventDefault();
      if (pendingRef.current || swapLock.current) return;
      if (Math.abs(event.deltaY) < 12) return;
      const now = Date.now();
      if (now < wheelLock.current) return;
      const direction = wheelDirection(event.deltaY);
      if (!direction) return;
      wheelLock.current = now + 520;
      if (direction === "next") requestNext();
      else requestPrev();
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.isContentEditable);
      if (event.key === "Escape" && openRef.current) {
        event.preventDefault();
        closeRating();
        return;
      }
      if (typing) return;
      if (openRef.current) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          closeRating();
        }
        return;
      }
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        requestNext();
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        requestPrev();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        openRating();
      }
    };

    const onEnd = (event: TransitionEvent) => {
      if (event.target !== stack || event.propertyName !== "transform") return;
      const action = pendingRef.current;
      if (!action) return;
      pendingRef.current = null;
      window.clearTimeout(fallback.current);
      if (action === "next") finishNext();
      else finishPrev();
    };

    const onResize = () => {
      if (!openRef.current) return;
      paintShift(-(frameRef.current?.clientWidth || window.innerWidth), false);
    };

    node.addEventListener("pointerdown", onDown);
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerup", onUp);
    node.addEventListener("pointercancel", onUp);
    node.addEventListener("click", onClick, true);
    node.addEventListener("wheel", onWheel, { passive: false });
    stack.addEventListener("transitionend", onEnd);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      node.removeEventListener("pointerdown", onDown);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerup", onUp);
      node.removeEventListener("pointercancel", onUp);
      node.removeEventListener("click", onClick, true);
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("scroll", pin);
      stack.removeEventListener("transitionend", onEnd);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(fallback.current);
    };
  }, []);

  const previous = [...back.current].reverse().find((visit) => !isRejected(visit.piece, character))?.piece ?? null;
  const upcoming = [...forward.current].reverse().find((visit) => !isRejected(visit.piece, character))?.piece ?? null;
  const name = piece ? artistLabel(piece.artist) : "";

  return (
    <div
      ref={frameRef}
      data-feed-root
      data-piece={piece ? `${piece.sourceName}:${piece.postId}` : ""}
      data-rating={open ? "open" : "closed"}
      data-can-back={canGoBack ? "yes" : "no"}
      data-trail={trailTick}
      className="feed-root fixed top-0 right-0 left-0 overflow-clip bg-paper text-ink"
    >
      <div ref={trackRef} className="flex h-full w-[200%]">
        <section className="relative h-full w-1/2 overflow-hidden" inert={open} aria-hidden={open}>
          <div ref={stackRef} className="absolute inset-0">
            <div className="absolute inset-x-0 bottom-full h-full bg-paper" aria-hidden="true">
              {previous && (
                <FillPicture
                  key={`${previous.sourceName}:${previous.postId}`}
                  piece={previous}
                  character={character}
                  onPainted={() => notePainted(previous, false)}
                />
              )}
            </div>
            <div className="absolute inset-0 bg-paper-deep">
              {piece ? (
                <FillPicture
                  key={`${piece.sourceName}:${piece.postId}`}
                  piece={piece}
                  character={character}
                  live
                  onPainted={() => notePainted(piece, true)}
                  onBroken={() => {
                    const failed = piece.postId;
                    closeRating(false);
                    setPiece(null);
                    setDraft(EMPTY_DRAFT);
                    setNotice(null);
                    void fetchFresh(failed);
                  }}
                />
              ) : (
                <GettingLine />
              )}
              {piece && (
                <PictureChecks
                  piece={piece}
                  character={character}
                  onYes={() => sayYes(piece, character)}
                  onNo={() => void onNotNatsuki()}
                  onFlag={() => void onNotOkay()}
                />
              )}
              {piece && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink/75 via-ink/35 to-transparent px-4 pt-16">
                  <div className="feed-safe-bottom">
                    <p className="truncate text-base font-medium text-on-stamp">{name}</p>
                    {notice && <p className="text-sm font-medium text-on-stamp">{notice}</p>}
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="pointer-events-auto flex min-w-0 items-center gap-3 text-sm">
                        {piece.originLabel &&
                          (piece.originUrl ? (
                            <a
                              href={piece.originUrl}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="inline-flex h-11 min-w-0 items-center gap-1 truncate text-on-stamp underline decoration-line underline-offset-4"
                            >
                              <span className="truncate">{piece.originLabel}</span>
                              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                            </a>
                          ) : (
                            <span className="truncate text-on-stamp">{piece.originLabel}</span>
                          ))}
                        <a
                          href={piece.boardUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex h-11 shrink-0 items-center gap-1 text-on-stamp underline decoration-line underline-offset-4"
                        >
                          {piece.sourceName}
                          <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </p>
                      <button
                        type="button"
                        onClick={openRating}
                        className="pointer-events-auto h-11 shrink-0 rounded-full bg-card px-4 text-sm font-medium text-ink"
                      >
                        Rate
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="absolute inset-x-0 top-full h-full bg-paper-deep" aria-hidden="true">
              {incoming ? (
                <FillPicture
                  key={`${incoming.sourceName}:${incoming.postId}`}
                  piece={incoming}
                  character={character}
                  onPainted={() => notePainted(incoming, false)}
                />
              ) : waitingNext ? (
                <GettingLine />
              ) : (
                upcoming && (
                  <FillPicture
                    key={`${upcoming.sourceName}:${upcoming.postId}`}
                    piece={upcoming}
                    character={character}
                    onPainted={() => notePainted(upcoming, false)}
                  />
                )
              )}
            </div>
          </div>
          <SiteHeader overlay onSwitch={onSwitch} />
        </section>
        <section className="h-full w-1/2" inert={!open} aria-hidden={!open}>
          <RatingScreen
            piece={piece}
            character={character}
            draft={draft}
            notice={notice}
            active={open}
            onDraft={setDraft}
            onFile={onFile}
            onBack={() => closeRating()}
          />
        </section>
      </div>
    </div>
  );
}
