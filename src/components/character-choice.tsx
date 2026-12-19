import { characterName, type CharacterId } from "@/lib/character";
import { SiteHeader } from "@/components/site-header";

export function CharacterChoice({
  onPick,
}: {
  onPick: (character: CharacterId) => void;
}) {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <SiteHeader />
      <main className="mx-auto flex max-w-md flex-col px-4 py-10">
        <h1 className="font-display text-3xl tracking-tight">Which fanart?</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Pick one to start. You can switch later. Each one keeps its own shelf and notes.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onPick("natsuki")}
            className="h-14 rounded-lg bg-stamp px-4 text-left text-base font-medium text-on-stamp"
          >
            {characterName("natsuki")}
            <span className="mt-0.5 block text-sm font-normal text-on-stamp">Doki Doki Literature Club</span>
          </button>
          <button
            type="button"
            onClick={() => onPick("gojo")}
            className="h-14 rounded-lg border border-line bg-card px-4 text-left text-base font-medium text-ink"
          >
            {characterName("gojo")}
            <span className="mt-0.5 block text-sm font-normal text-muted">Jujutsu Kaisen</span>
          </button>
        </div>
      </main>
    </div>
  );
}
