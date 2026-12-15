import { clsx } from "clsx";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { imageSrc } from "@/lib/image-src";
import type { Piece } from "@/lib/piece";

function OutLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4"
    >
      {children}
      <ExternalLink className="size-3.5" aria-hidden="true" />
    </a>
  );
}

export function PieceFrame({
  piece,
  onBroken,
}: {
  piece: Piece;
  onBroken: () => void;
}) {
  const [ready, setReady] = useState(false);
  const alt =
    piece.artist === "Unknown artist"
      ? "Fanart of Natsuki"
      : `Fanart of Natsuki by ${piece.artist}`;

  return (
    <figure className="border border-line bg-card p-2 sm:p-3">
      <div className="stage relative bg-paper-deep">
        <img
          key={piece.imageUrl}
          src={imageSrc(piece.imageUrl)}
          alt={alt}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => setReady(true)}
          onError={onBroken}
          className={clsx(
            "h-full w-full object-contain transition-opacity duration-200",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
        {!ready && (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-muted">
            Loading the file…
          </p>
        )}
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1 pt-3">
        <p className="font-medium">{piece.artist}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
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
