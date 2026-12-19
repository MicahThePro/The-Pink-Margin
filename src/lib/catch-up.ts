import { clearLocalBad, clearLocalNos } from "@/lib/natsuki-check";
import { shareOlderNotes, withholdNotes } from "@/lib/publish-review";
import { removeReviews } from "@/lib/reviews";

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

async function idList(path: string): Promise<string[]> {
  const origin = apiOrigin();
  if (!origin) return [];
  try {
    const response = await fetch(`${origin}${path}`);
    if (!response.ok) return [];
    const body = (await response.json()) as { ids?: unknown };
    return Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export async function catchUp() {
  const gone = await idList("/api/gone");
  withholdNotes(gone);
  removeReviews(gone);
  clearLocalNos(await idList("/api/restored"), "natsuki");
  clearLocalNos(await idList("/api/restored?character=gojo"), "gojo");
  clearLocalBad(await idList("/api/okay"), "natsuki");
  clearLocalBad(await idList("/api/okay?character=gojo"), "gojo");
  await shareOlderNotes();
}
