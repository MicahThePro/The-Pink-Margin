import { Link, useRouterState } from "@tanstack/react-router";
import { clsx } from "clsx";
import { useReviews } from "@/lib/reviews";

export function SiteHeader({ className }: { className?: string }) {
  const reviews = useReviews();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const onShelf = path === "/shelf";

  return (
    <header className="shrink-0 border-b border-line">
      <div
        className={clsx(
          "mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2",
          className,
        )}
      >
        <Link to="/" className="min-w-0 rounded-md">
          <p className="truncate font-display text-lg leading-none tracking-tight">
            The <span className="text-stamp">Pink</span> Margin
          </p>
          <p className="mt-1 truncate text-xs text-muted">Score if you want. Notes stay here.</p>
        </Link>
        <Link
          to={onShelf ? "/" : "/shelf"}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          {onShelf ? "The desk" : "Shelf"}
          {!onShelf && <span className="tabular-nums text-muted">{reviews.length}</span>}
        </Link>
      </div>
    </header>
  );
}
