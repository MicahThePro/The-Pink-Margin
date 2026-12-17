import { Link, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import { HeadsUp, showNoteAgain } from "@/components/heads-up";
import { useReviews } from "@/lib/reviews";

/** Temporary control. Set to true to show "Show the note again". */
export const SHOW_NOTE_AGAIN = false;

export function SiteHeader({
  className,
  bleed = false,
}: {
  className?: string;
  bleed?: boolean;
}) {
  const reviews = useReviews();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const plain = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  const onShelf = plain === "/shelf";

  return (
    <header className="shrink-0 border-b border-line">
      <div
        className={clsx(
          "mx-auto flex items-center justify-between gap-3 py-2",
          bleed ? "max-w-none px-3 lg:px-8" : "max-w-6xl px-3",
          className,
        )}
      >
        <Link to="/" className="min-w-0 rounded-md">
          <p className="truncate font-display text-lg leading-none tracking-tight">
            Natsuki <span className="text-stamp">notes</span>
          </p>
        </Link>
        <Link
          to={onShelf ? "/" : "/shelf"}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          {onShelf ? "This one" : "Shelf"}
          {!onShelf && <span className="tabular-nums text-muted">{reviews.length}</span>}
        </Link>
      </div>
      {SHOW_NOTE_AGAIN && (
        <div
          className={clsx(
            "mx-auto pb-2",
            bleed ? "px-3 lg:px-8" : "max-w-6xl px-3 sm:px-6",
          )}
        >
          <button
            type="button"
            onClick={showNoteAgain}
            className="h-11 w-full rounded-lg border border-line bg-card px-4 text-sm font-medium text-ink"
          >
            Show the note again
          </button>
        </div>
      )}
      <HeadsUp />
    </header>
  );
}
