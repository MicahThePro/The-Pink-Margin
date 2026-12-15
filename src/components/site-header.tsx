import { Link, useRouterState } from "@tanstack/react-router";
import { useReviews } from "@/lib/reviews";

export function SiteHeader() {
  const reviews = useReviews();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const onShelf = path === "/shelf";

  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" className="min-w-0 rounded-md">
          <p className="font-display text-xl leading-none tracking-tight sm:text-2xl">
            The <span className="text-stamp">Pink</span> Margin
          </p>
          <p className="mt-1 text-sm text-muted">Score one Natsuki piece out of ten, then file the note.</p>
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
