import { useEffect, useState } from "react";
import { questionSettled } from "@/lib/natsuki-check";
import type { Piece } from "@/lib/piece";

export function PictureChecks({
  piece,
  onYes,
  onNo,
  onFlag,
}: {
  piece: Piece;
  onYes: () => void;
  onNo: () => void;
  onFlag: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const key = `${piece.sourceName}:${piece.postId}`;

  useEffect(() => {
    setAsking(false);
  }, [key]);

  const ask = !questionSettled(piece);

  return (
    <div className="pointer-events-none absolute top-24 left-3 z-20 flex w-64 flex-col items-start gap-2">
      {ask &&
        (!asking ? (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="pointer-events-auto h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
          >
            Natsuki?
          </button>
        ) : (
          <div className="pointer-events-auto w-full rounded-lg border border-line bg-card p-3">
            <p className="text-sm leading-5 text-ink">Is this actually Natsuki?</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onYes();
                  setAsking(false);
                }}
                className="h-11 flex-1 rounded-lg border border-line bg-card px-3 text-sm font-medium text-ink"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={onNo}
                className="h-11 flex-1 rounded-lg bg-stamp px-3 text-sm font-medium text-on-stamp"
              >
                No
              </button>
            </div>
          </div>
        ))}
      <button
        type="button"
        onClick={onFlag}
        className="pointer-events-auto h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
      >
        Not okay
      </button>
    </div>
  );
}
