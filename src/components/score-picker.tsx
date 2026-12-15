import { clsx } from "clsx";
import { Star } from "lucide-react";
import { useState } from "react";

export function ScorePicker({
  score,
  onChange,
}: {
  score: number | null;
  onChange: (score: number) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? score ?? 0;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium">Score</p>
        <p className="font-display text-3xl leading-none tabular-nums">
          {score ?? "–"}
          <span className="ml-1 text-base text-muted">/10</span>
        </p>
      </div>
      <div role="radiogroup" aria-label="Score out of 10" className="grid grid-cols-5 gap-2">
        {Array.from({ length: 10 }, (_, index) => {
          const n = index + 1;
          const on = shown > 0 && n <= shown;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={score === n}
              aria-label={`${n} out of 10`}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setHover(n);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setHover(null);
              }}
              onClick={() => {
                onChange(n);
                setHover(null);
              }}
              className={clsx(
                "flex h-14 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs tabular-nums transition-colors duration-150",
                on
                  ? "border-stamp bg-stamp text-on-stamp"
                  : "border-line bg-card text-muted",
              )}
            >
              <Star className="size-4" fill={on ? "currentColor" : "none"} strokeWidth={1.75} />
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
