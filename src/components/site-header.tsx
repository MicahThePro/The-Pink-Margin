import { Link, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import { HeadsUp, showNoteAgain } from "@/components/heads-up";
import { characterName } from "@/lib/character";
import { useChosen } from "@/lib/chosen-character";
import { useReviews } from "@/lib/reviews";

/** Temporary control. Set to true to show "Show the note again". */
export const SHOW_NOTE_AGAIN = false;

export const SWITCH_KEY = "pink-margin.switch";

export function SiteHeader({
  className,
  bleed = false,
  overlay = false,
  onSwitch,
}: {
  className?: string;
  bleed?: boolean;
  overlay?: boolean;
  onSwitch?: () => void;
}) {
  const reviews = useReviews();
  const chosen = useChosen();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const plain = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  const onShelf = plain === "/shelf";
  const title = chosen ? characterName(chosen) : "Fanart";

  return (
    <header
      className={clsx(
        overlay
          ? "pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-ink/60 to-transparent"
          : "shrink-0 border-b border-line",
      )}
    >
      <div
        className={clsx(
          "mx-auto flex items-center justify-between gap-3",
          overlay ? "feed-safe-top px-3 pb-8" : "py-2",
          !overlay && (bleed ? "max-w-none px-3 lg:px-8" : "max-w-6xl px-3"),
          className,
        )}
      >
        <Link to="/" className={clsx("min-w-0 rounded-md", overlay && "pointer-events-auto")}>
          <p
            className={clsx(
              "truncate font-display text-lg leading-none tracking-tight",
              overlay && "text-on-stamp",
            )}
          >
            {title} <span className="text-stamp">notes</span>
          </p>
        </Link>
        <div className={clsx("flex shrink-0 items-center gap-2", overlay && "pointer-events-auto")}>
          {chosen && onSwitch && (
            <button
              type="button"
              onClick={onSwitch}
              className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
            >
              Switch
            </button>
          )}
          {chosen && !onSwitch && (
            <Link
              to="/"
              onClick={() => {
                try {
                  window.sessionStorage.setItem(SWITCH_KEY, "1");
                } catch {
                  // The feed still opens. They can switch from there.
                }
              }}
              className="inline-flex h-11 items-center rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
            >
              Switch
            </Link>
          )}
          <Link
            to={onShelf ? "/" : "/shelf"}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
          >
            {onShelf ? "This one" : "Shelf"}
            {!onShelf && chosen && <span className="tabular-nums text-muted">{reviews.length}</span>}
          </Link>
        </div>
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
