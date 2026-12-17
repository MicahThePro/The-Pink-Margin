import { clsx } from "clsx";
import { Star } from "lucide-react";
import { useState } from "react";

export function ScorePicker({
  score,
  onChange,
}: {
  score: number | null;
  onChange: (score: number | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? score ?? 0;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <p className="text-sm font-medium">
          Score
          <span className="ml-2 font-normal text-muted">if you want</span>
        </p>
        <p className="text-sm tabular-nums text-muted">
          {score ?? "–"}
          <span className="ml-0.5">/10</span>
        </p>
      </div>
      <div
        role="radiogroup"
        aria-label="Score out of 10, if you want one. Leave it blank to skip."
        className="grid grid-cols-5 gap-1"
      >
        {Array.from({ length: 10 }, (_, index) => {
          const n = index + 1;
          const on = shown > 0 && n <= shown;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={score === n}
              aria-label={score === n ? `Clear ${n} out of 10` : `Give it a ${n} out of 10`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHover(n);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setHover(null);
              }}
              onClick={() => {
                onChange(score === n ? null : n);
                setHover(null);
              }}
              className={clsx(
                "flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs tabular-nums transition-colors duration-150",
                on
                  ? "border-stamp bg-stamp text-on-stamp"
                  : "border-line bg-card text-muted",
              )}
            >
              <Star className="size-3.5" fill={on ? "currentColor" : "none"} strokeWidth={1.75} />
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
