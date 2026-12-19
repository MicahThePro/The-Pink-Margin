import { useEffect, useState } from "react";
import { characterName, type CharacterId } from "@/lib/character";
import { questionSettled } from "@/lib/natsuki-check";
import type { Piece } from "@/lib/piece";

export function PictureChecks({
  piece,
  character,
  onYes,
  onNo,
  onFlag,
}: {
  piece: Piece;
  character: CharacterId;
  onYes: () => void;
  onNo: () => void;
  onFlag: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const key = `${piece.sourceName}:${piece.postId}`;
  const name = characterName(character);

  useEffect(() => {
    setAsking(false);
    setConfirming(false);
  }, [key]);

  const ask = !questionSettled(piece, character);

  return (
    <div className="pointer-events-none absolute top-24 left-3 z-20 flex w-64 flex-col items-start gap-2">
      {ask &&
        (!asking ? (
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="pointer-events-auto h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
          >
            {name}?
          </button>
        ) : (
          <div className="pointer-events-auto w-full rounded-lg border border-line bg-card p-3">
            <p className="text-sm leading-5 text-ink">{`Is this actually ${name}?`}</p>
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
      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="pointer-events-auto h-11 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink"
        >
          Not okay
        </button>
      ) : (
        <div className="pointer-events-auto w-full rounded-lg border border-line bg-card p-3">
          <p className="text-sm leading-5 text-ink">Hide this for everyone?</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="h-11 flex-1 rounded-lg border border-line bg-card px-3 text-sm font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onFlag}
              className="h-11 flex-1 rounded-lg bg-stamp px-3 text-sm font-medium text-on-stamp"
            >
              Yes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
