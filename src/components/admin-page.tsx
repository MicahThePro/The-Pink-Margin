import { clsx } from "clsx";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { characterName, parseCharacter, type CharacterId } from "@/lib/character";
import { writeChosen } from "@/lib/chosen-character";
import { imageSrc } from "@/lib/image-src";
import { catchUp } from "@/lib/catch-up";
import { mergeNotes } from "@/lib/merge-notes";
import { artistLabel } from "@/lib/piece";
import { publishReviews, withholdNotes } from "@/lib/publish-review";
import { removeReview, shelfReviewsFor } from "@/lib/reviews";
import { savedWhen } from "@/lib/saved-at";

type StoredReview = {
  id: string;
  postId: number;
  imageUrl: string;
  artist: string;
  boardUrl: string;
  sourceName: string;
  score: number | null;
  like: string;
  dislike: string;
  savedAt: number;
  character?: CharacterId;
};

type HiddenPiece = {
  sourceName: string;
  postId: number;
  imageUrl: string | null;
  artist: string | null;
  character?: CharacterId;
};

type View = "notes" | "hidden" | "flagged";
type Sort = "new" | "old" | "high" | "low";
type Source = "all" | "Danbooru" | "Safebooru";

const sorts: { id: Sort; label: string }[] = [
  { id: "new", label: "Latest" },
  { id: "old", label: "Oldest" },
  { id: "high", label: "Highest" },
  { id: "low", label: "Lowest" },
];

const sources: { id: Source; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Danbooru", label: "Danbooru" },
  { id: "Safebooru", label: "Safebooru" },
];

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

function isStored(value: unknown): value is StoredReview {
  if (!value || typeof value !== "object") return false;
  const review = value as StoredReview;
  return (
    typeof review.id === "string" &&
    typeof review.postId === "number" &&
    typeof review.imageUrl === "string" &&
    typeof review.artist === "string" &&
    typeof review.boardUrl === "string" &&
    typeof review.sourceName === "string" &&
    (review.score === null || typeof review.score === "number") &&
    typeof review.like === "string" &&
    typeof review.dislike === "string" &&
    typeof review.savedAt === "number" &&
    (review.character === undefined || review.character === "natsuki" || review.character === "gojo")
  );
}

function isHidden(value: unknown): value is HiddenPiece {
  if (!value || typeof value !== "object") return false;
  const piece = value as HiddenPiece;
  return (
    (piece.sourceName === "Danbooru" || piece.sourceName === "Safebooru") &&
    typeof piece.postId === "number" &&
    (piece.imageUrl === null || typeof piece.imageUrl === "string") &&
    (piece.artist === null || typeof piece.artist === "string") &&
    (piece.character === undefined || piece.character === "natsuki" || piece.character === "gojo")
  );
}

function ofCharacter(value: { character?: CharacterId }, character: CharacterId): boolean {
  return parseCharacter(value.character) === character;
}

function uniqueNotes(reviews: StoredReview[], character: CharacterId): StoredReview[] {
  const seen = new Set<string>();
  const next: StoredReview[] = [];
  for (const review of reviews) {
    if (!ofCharacter(review, character) || seen.has(review.id)) continue;
    seen.add(review.id);
    next.push(review);
  }
  return next;
}

async function askForNotes(
  password: string,
): Promise<{ reviews: StoredReview[]; hidden: HiddenPiece[]; flagged: HiddenPiece[] } | { error: string }> {
  const origin = apiOrigin();
  if (!origin) return { error: "Couldn't reach the notes." };
  try {
    const response = await fetch(`${origin}/api/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = (await response.json().catch(() => null)) as {
      error?: unknown;
      reviews?: unknown;
      hidden?: unknown;
      flagged?: unknown;
    } | null;
    if (!response.ok) {
      const message = body && typeof body.error === "string" ? body.error.slice(0, 80) : "That isn't the password.";
      return { error: message };
    }
    const reviews = Array.isArray(body?.reviews) ? body.reviews.filter(isStored) : [];
    const hidden = Array.isArray(body?.hidden) ? body.hidden.filter(isHidden) : [];
    const flagged = Array.isArray(body?.flagged) ? body.flagged.filter(isHidden) : [];
    return { reviews, hidden, flagged };
  } catch {
    return { error: "Couldn't reach the notes." };
  }
}

async function postMove(
  password: string,
  extra: Record<string, unknown>,
): Promise<{ removed: string[] } | { error: string }> {
  const origin = apiOrigin();
  if (!origin) return { error: "Couldn't reach the notes." };
  try {
    const response = await fetch(`${origin}/api/admin/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, ...extra }),
    });
    const body = (await response.json().catch(() => null)) as { error?: unknown; removed?: unknown } | null;
    if (!response.ok) {
      const message = body && typeof body.error === "string" ? body.error.slice(0, 80) : "That isn't the password.";
      return { error: message };
    }
    const removed = Array.isArray(body?.removed) ? body.removed.filter((id): id is string => typeof id === "string") : [];
    return { removed };
  } catch {
    return { error: "Couldn't reach the notes." };
  }
}

function samePiece(piece: HiddenPiece, sourceName: string, postId: number, character: CharacterId): boolean {
  return (
    piece.sourceName === sourceName &&
    piece.postId === postId &&
    parseCharacter(piece.character) === character
  );
}

function asHidden(piece: {
  sourceName: string;
  postId: number;
  imageUrl: string | null;
  artist: string | null;
  character: CharacterId;
}): HiddenPiece {
  return piece;
}

function boardUrl(piece: HiddenPiece): string {
  return piece.sourceName === "Danbooru"
    ? `https://danbooru.donmai.us/posts/${piece.postId}`
    : `https://safebooru.org/index.php?page=post&s=view&id=${piece.postId}`;
}

function byScore(direction: "high" | "low") {
  return (a: StoredReview, b: StoredReview) => {
    if (a.score === null && b.score === null) return b.savedAt - a.savedAt;
    if (a.score === null) return 1;
    if (b.score === null) return -1;
    const diff = direction === "high" ? b.score - a.score : a.score - b.score;
    return diff || b.savedAt - a.savedAt;
  };
}

function matchesQuery(parts: string[], query: string): boolean {
  if (!query) return true;
  return parts.join("\n").toLowerCase().includes(query);
}

export function AdminPage({ character }: { character: CharacterId }) {
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [reviews, setReviews] = useState<StoredReview[] | null>(null);
  const [hidden, setHidden] = useState<HiddenPiece[]>([]);
  const [flagged, setFlagged] = useState<HiddenPiece[]>([]);
  const [view, setView] = useState<View>("notes");
  const [sort, setSort] = useState<Sort>("new");
  const [source, setSource] = useState<Source>("all");
  const [query, setQuery] = useState("");
  const sessionRef = useRef<string | null>(null);
  const busyRef = useRef(false);
  const refreshing = useRef(false);
  sessionRef.current = session;
  busyRef.current = busy;

  useEffect(() => {
    writeChosen(character);
  }, [character]);

  useEffect(() => {
    if (!session) return;
    let stopped = false;

    async function pull() {
      const password = sessionRef.current;
      if (!password || stopped || refreshing.current || busyRef.current) return;
      if (document.visibilityState === "hidden") return;
      refreshing.current = true;
      await catchUp();
      const result = await askForNotes(password);
      refreshing.current = false;
      if (stopped || sessionRef.current !== password) return;
      if ("error" in result) {
        if (result.error !== "That isn't the password.") return;
        setSession(null);
        setReviews(null);
        setHidden([]);
        setFlagged([]);
        setRefusal(result.error);
        return;
      }
      const shelf = shelfReviewsFor(character);
      setReviews(uniqueNotes(mergeNotes(result.reviews, shelf), character));
      setHidden(result.hidden);
      setFlagged(result.flagged);
    }

    const timer = window.setInterval(() => {
      void pull();
    }, 8000);
    function onVisible() {
      if (document.visibilityState === "visible") void pull();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session, character]);

  const needle = query.trim().toLowerCase();
  const characterNotes = (reviews ?? []).filter((review) => ofCharacter(review, character));
  const characterHidden = hidden.filter((piece) => ofCharacter(piece, character));
  const characterFlagged = flagged.filter((piece) => ofCharacter(piece, character));
  const who = characterName(character);

  const visibleNotes = useMemo(() => {
    if (!reviews) return [];
    const next = reviews.filter(
      (review) =>
        ofCharacter(review, character) &&
        (source === "all" || review.sourceName === source) &&
        matchesQuery([review.artist, review.like, review.dislike, review.sourceName, String(review.score ?? "")], needle),
    );
    if (sort === "old") next.sort((a, b) => a.savedAt - b.savedAt);
    else if (sort === "high") next.sort(byScore("high"));
    else if (sort === "low") next.sort(byScore("low"));
    else next.sort((a, b) => b.savedAt - a.savedAt);
    return next;
  }, [reviews, sort, source, needle, character]);

  const visibleFlagged = useMemo(() => {
    return flagged.filter(
      (piece) =>
        ofCharacter(piece, character) &&
        (source === "all" || piece.sourceName === source) &&
        matchesQuery([piece.artist ?? "", piece.sourceName, String(piece.postId)], needle),
    );
  }, [flagged, source, needle, character]);

  const visibleHidden = useMemo(() => {
    return hidden.filter(
      (piece) =>
        ofCharacter(piece, character) &&
        (source === "all" || piece.sourceName === source) &&
        matchesQuery([piece.artist ?? "", piece.sourceName, String(piece.postId)], needle),
    );
  }, [hidden, source, needle, character]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setRefusal(null);
    await catchUp();
    const result = await askForNotes(password);
    if ("error" in result) {
      setPassword("");
      setBusy(false);
      setReviews(null);
      setSession(null);
      setRefusal(result.error);
      return;
    }
    const shelf = shelfReviewsFor(character);
    const storedIds = new Set(result.reviews.map((review) => review.id));
    setSession(password);
    setPassword("");
    setReviews(uniqueNotes(mergeNotes(result.reviews, shelf), character));
    setHidden(result.hidden);
    setFlagged(result.flagged);
    setBusy(false);
    await publishReviews(shelf.filter((review) => !storedIds.has(review.id)));
  }

  function dropReviews(ids: string[]) {
    if (ids.length === 0) return;
    withholdNotes(ids);
    for (const id of ids) removeReview(id);
    const drop = new Set(ids);
    setReviews((current) => (current ? current.filter((item) => !drop.has(item.id)) : current));
  }

  async function moveRated(review: StoredReview, to: "no" | "bad" | "delete") {
    if (!session || busy) return;
    setBusy(true);
    setRefusal(null);
    const result = await postMove(session, {
      character,
      from: "rated",
      to,
      id: review.id,
    });
    setBusy(false);
    if ("error" in result) {
      setRefusal(result.error);
      return;
    }
    const removed = result.removed.length > 0 ? result.removed : [review.id];
    dropReviews(removed);
    if (to === "delete") return;
    const next = asHidden({
      sourceName: review.sourceName,
      postId: review.postId,
      imageUrl: review.imageUrl,
      artist: review.artist,
      character,
    });
    if (to === "no") {
      setFlagged((current) => current.filter((piece) => !samePiece(piece, review.sourceName, review.postId, character)));
      setHidden((current) =>
        current.some((piece) => samePiece(piece, review.sourceName, review.postId, character)) ? current : [next, ...current],
      );
      return;
    }
    setHidden((current) => current.filter((piece) => !samePiece(piece, review.sourceName, review.postId, character)));
    setFlagged((current) =>
      current.some((piece) => samePiece(piece, review.sourceName, review.postId, character)) ? current : [next, ...current],
    );
  }

  async function moveHidden(piece: HiddenPiece, from: "no" | "bad", to: "no" | "bad" | "feed") {
    if (!session || busy) return;
    setBusy(true);
    setRefusal(null);
    const result = await postMove(session, {
      character,
      from,
      to,
      sourceName: piece.sourceName,
      postId: piece.postId,
    });
    setBusy(false);
    if ("error" in result) {
      setRefusal(result.error);
      return;
    }
    const keep = (item: HiddenPiece) => !samePiece(item, piece.sourceName, piece.postId, character);
    if (from === "no") setHidden((current) => current.filter(keep));
    else setFlagged((current) => current.filter(keep));
    if (to === "feed") return;
    const next = asHidden({
      sourceName: piece.sourceName,
      postId: piece.postId,
      imageUrl: piece.imageUrl,
      artist: piece.artist,
      character,
    });
    if (to === "no") {
      setHidden((current) => (current.some((item) => samePiece(item, piece.sourceName, piece.postId, character)) ? current : [next, ...current]));
      return;
    }
    setFlagged((current) =>
      current.some((item) => samePiece(item, piece.sourceName, piece.postId, character)) ? current : [next, ...current],
    );
  }

  const open = reviews !== null && session !== null;

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <SiteHeader className="sm:px-6" />
      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6">
        <h1 className="font-display text-3xl tracking-tight">All the notes</h1>
        <p className="mt-1 text-sm text-muted">Saved from the shelf.</p>
        {!open && (
          <form onSubmit={(event) => void submit(event)} className="mt-6 flex max-w-sm flex-col gap-2">
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 h-11 w-full rounded-lg border border-line bg-card px-3 text-base text-ink"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="h-11 rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp disabled:opacity-50"
            >
              {busy ? "Hang on…" : "Show the notes"}
            </button>
          </form>
        )}
        {refusal && (
          <p role="alert" className="mt-3 text-sm font-medium text-stamp">
            {refusal}
          </p>
        )}
        {open && (
          <div className="mt-6 flex flex-col gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="What to show">
              <FilterButton pressed={view === "notes"} onClick={() => setView("notes")}>
                {`Notes ${characterNotes.length}`}
              </FilterButton>
              <FilterButton pressed={view === "hidden"} onClick={() => setView("hidden")}>
                {`Not ${who} ${characterHidden.length}`}
              </FilterButton>
              <FilterButton pressed={view === "flagged"} onClick={() => setView("flagged")}>
                {`Not okay ${characterFlagged.length}`}
              </FilterButton>
            </div>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={view === "notes" ? "Artist or a note" : "Artist or a post"}
              aria-label={view === "notes" ? "Filter notes" : "Filter pictures"}
              className="h-11 w-full rounded-lg border border-line bg-card px-3 text-base text-ink placeholder:text-muted sm:max-w-sm"
            />
            <div className="flex flex-wrap gap-2">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Source">
                {sources.map((option) => (
                  <FilterButton key={option.id} pressed={source === option.id} onClick={() => setSource(option.id)}>
                    {option.label}
                  </FilterButton>
                ))}
              </div>
              {view === "notes" && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Sort these notes">
                  {sorts.map((option) => (
                    <FilterButton key={option.id} pressed={sort === option.id} onClick={() => setSort(option.id)}>
                      {option.label}
                    </FilterButton>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        {open && view === "notes" && characterNotes.length === 0 && (
          <p className="mt-8 text-sm text-muted">Nothing stored yet.</p>
        )}
        {open && view === "notes" && characterNotes.length > 0 && visibleNotes.length === 0 && (
          <p className="mt-8 text-sm text-muted">Nothing matches.</p>
        )}
        {open && view === "notes" && visibleNotes.length > 0 && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleNotes.map((review) => (
              <li key={review.id}>
                <NoteCard
                  review={review}
                  who={who}
                  busy={busy}
                  onDelete={() => void moveRated(review, "delete")}
                  onHide={() => void moveRated(review, "no")}
                  onFlag={() => void moveRated(review, "bad")}
                />
              </li>
            ))}
          </ul>
        )}
        {open && view === "hidden" && characterHidden.length === 0 && (
          <p className="mt-8 text-sm text-muted">{`Nothing marked as not ${who}.`}</p>
        )}
        {open && view === "hidden" && characterHidden.length > 0 && visibleHidden.length === 0 && (
          <p className="mt-8 text-sm text-muted">Nothing matches.</p>
        )}
        {open && view === "flagged" && characterFlagged.length === 0 && (
          <p className="mt-8 text-sm text-muted">Nothing marked not okay.</p>
        )}
        {open && view === "flagged" && characterFlagged.length > 0 && visibleFlagged.length === 0 && (
          <p className="mt-8 text-sm text-muted">Nothing matches.</p>
        )}
        {open && view === "flagged" && visibleFlagged.length > 0 && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleFlagged.map((piece) => (
              <li key={`${piece.sourceName}:${piece.postId}`}>
                <HiddenCard
                  piece={piece}
                  busy={busy}
                  moveLabel={`Not ${who}`}
                  onMove={() => void moveHidden(piece, "bad", "no")}
                  onRestore={() => void moveHidden(piece, "bad", "feed")}
                />
              </li>
            ))}
          </ul>
        )}
        {open && view === "hidden" && visibleHidden.length > 0 && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleHidden.map((piece) => (
              <li key={`${piece.sourceName}:${piece.postId}`}>
                <HiddenCard
                  piece={piece}
                  busy={busy}
                  moveLabel="Not okay"
                  onMove={() => void moveHidden(piece, "no", "bad")}
                  onRestore={() => void moveHidden(piece, "no", "feed")}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function FilterButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={clsx(
        "h-11 rounded-full border px-4 text-sm",
        pressed ? "border-stamp bg-card text-ink" : "border-line bg-card text-muted",
      )}
    >
      {children}
    </button>
  );
}

function NoteCard({
  review,
  who,
  busy,
  onDelete,
  onHide,
  onFlag,
}: {
  review: StoredReview;
  who: string;
  busy: boolean;
  onDelete: () => void;
  onHide: () => void;
  onFlag: () => void;
}) {
  const [pending, setPending] = useState<"hide" | "flag" | "delete" | null>(null);
  return (
    <article className="flex h-full flex-col border border-line bg-card p-2">
      <div className="flex aspect-square items-center justify-center bg-paper-deep">
        <img src={imageSrc(review.imageUrl)} alt="" referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" />
      </div>
      <div className="flex flex-1 flex-col gap-2 px-2 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className="shrink-0 font-display text-3xl leading-none tabular-nums">
            {review.score ?? "–"}
            <span className="ml-1 text-base text-muted">{review.score === null ? "no score" : "/10"}</span>
          </p>
          <time dateTime={new Date(review.savedAt).toISOString()} className="text-right text-sm leading-5 text-muted">
            {savedWhen(review.savedAt)}
          </time>
        </div>
        <p className="text-sm text-muted">
          {artistLabel(review.artist)}
          <span className="mx-1.5">·</span>
          {review.sourceName}
        </p>
        <p className="text-sm leading-6">
          <span className="font-medium">Liked. </span>
          {review.like}
        </p>
        <p className="text-sm leading-6">
          <span className="font-medium">Didn't like. </span>
          {review.dislike}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (pending === "hide") onHide();
              else setPending("hide");
            }}
            className="h-11 px-2 text-sm text-ink disabled:opacity-50"
          >
            {pending === "hide" ? "Yes, hide it" : `Not ${who}`}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (pending === "flag") onFlag();
              else setPending("flag");
            }}
            className="h-11 px-2 text-sm text-ink disabled:opacity-50"
          >
            {pending === "flag" ? "Yes, mark not okay" : "Not okay"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (pending === "delete") onDelete();
              else setPending("delete");
            }}
            className="h-11 px-2 text-sm text-muted disabled:opacity-50"
          >
            {pending === "delete" ? "Yes, delete it" : "Delete"}
          </button>
        </div>
      </div>
    </article>
  );
}

function HiddenCard({
  piece,
  busy,
  moveLabel,
  onMove,
  onRestore,
}: {
  piece: HiddenPiece;
  busy: boolean;
  moveLabel: string;
  onMove: () => void;
  onRestore: () => void;
}) {
  return (
    <article className="flex h-full flex-col border border-line bg-card p-2">
      <div className="flex aspect-square items-center justify-center bg-paper-deep">
        {piece.imageUrl ? (
          <img src={imageSrc(piece.imageUrl)} alt="" referrerPolicy="no-referrer" className="max-h-full max-w-full object-contain" />
        ) : (
          <p className="px-4 text-center text-sm text-muted">No picture stored</p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 px-2 py-3">
        <p className="text-sm text-muted">
          {artistLabel(piece.artist ?? "")}
          <span className="mx-1.5">·</span>
          {piece.sourceName}
        </p>
        <a
          href={boardUrl(piece)}
          target="_blank"
          rel="noreferrer noopener"
          className="text-sm text-ink underline decoration-line underline-offset-4"
        >
          Post {piece.postId}
        </a>
        <button
          type="button"
          disabled={busy}
          onClick={onMove}
          className="mt-auto h-11 rounded-lg border border-line bg-card px-3 text-sm text-ink disabled:opacity-50"
        >
          {moveLabel}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onRestore}
          className="h-11 rounded-lg border border-line bg-card px-3 text-sm text-ink disabled:opacity-50"
        >
          Show this picture again
        </button>
      </div>
    </article>
  );
}
