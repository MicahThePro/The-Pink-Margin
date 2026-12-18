import { clsx } from "clsx";
import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { imageSrc } from "@/lib/image-src";
import { artistLabel, type Piece } from "@/lib/piece";

function OutLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4"
    >
      {children}
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function PieceFrame({
  piece,
  ask,
  onBroken,
  onReady,
  onYes,
  onNo,
  onFlag,
}: {
  piece: Piece;
  ask: boolean;
  onBroken: () => void;
  onReady: () => void;
  onYes: () => void;
  onNo: () => void;
  onFlag: () => void;
}) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [kept, setKept] = useState(false);
  const brokenRef = useRef(onBroken);
  brokenRef.current = onBroken;
  const name = artistLabel(piece.artist);

  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => brokenRef.current(), 20000);
    return () => window.clearTimeout(timer);
  }, [ready, piece.imageUrl]);
  const alt = name === "No name" ? "Natsuki fanart" : `Natsuki fanart by ${name}`;

  const ratio = piece.width > 0 && piece.height > 0 ? piece.width / piece.height : 1;

  return (
    <figure
      className="piece-frame flex min-h-0 w-full flex-col border border-line bg-card p-1.5 lg:w-max lg:max-w-full lg:flex-none"
      style={{ "--piece-ratio": String(ratio) } as React.CSSProperties}
    >
      <div className="stage desk-stage relative bg-paper-deep">
        <img
          key={piece.imageUrl}
          src={imageSrc(piece.imageUrl)}
          alt={alt}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => {
            setReady(true);
            onReady();
          }}
          onError={onBroken}
          className={clsx(
            "absolute inset-0 h-full w-full object-contain transition-opacity duration-200",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
        {!ready && (
          <p className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-muted">
            Still loading…
          </p>
        )}
        {ready && (
          <div className="absolute top-2 left-2 z-10 flex max-w-[calc(100%-1rem)] flex-wrap items-start gap-2">
            {ask && !kept &&
              (!open ? (
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="h-11 rounded-full border border-line bg-card px-3 text-xs font-medium text-ink"
                >
                  Natsuki?
                </button>
              ) : (
                <div className="rounded-lg border border-line bg-card p-2">
                  <p className="text-xs leading-4 text-ink">Is this actually Natsuki?</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setKept(true);
                        onYes();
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
              className="h-11 rounded-full border border-line bg-card px-3 text-xs font-medium text-ink"
            >
              Not okay
            </button>
          </div>
        )}
      </div>
      <figcaption className="flex items-center justify-between gap-2 px-1 pt-1.5">
        <p className="min-w-0 truncate text-sm font-medium">{name}</p>
        <p className="flex shrink-0 items-center gap-2 text-xs text-muted">
          {piece.originLabel &&
            (piece.originUrl ? (
              <OutLink href={piece.originUrl}>{piece.originLabel}</OutLink>
            ) : (
              <span>{piece.originLabel}</span>
            ))}
          <OutLink href={piece.boardUrl}>{piece.sourceName}</OutLink>
        </p>
      </figcaption>
    </figure>
  );
}
