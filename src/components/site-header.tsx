import { Link, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import { HeadsUp } from "@/components/heads-up";
import { useReviews } from "@/lib/reviews";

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
          <p className="mt-1 truncate text-xs text-muted">Score's optional. Notes stay here.</p>
        </Link>
        <Link
          to={onShelf ? "/" : "/shelf"}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          {onShelf ? "This one" : "Shelf"}
          {!onShelf && <span className="tabular-nums text-muted">{reviews.length}</span>}
        </Link>
      </div>
      <HeadsUp />
    </header>
  );
}
