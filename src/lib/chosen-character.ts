import { useSyncExternalStore } from "react";
import { isCharacter, type CharacterId } from "@/lib/character";
import { characterFromPath } from "@/lib/character-path";

const KEY = "pink-margin.character.v1";

const listeners = new Set<() => void>();

export function readChosen(): CharacterId | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return isCharacter(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function writeChosen(id: CharacterId) {
  try {
    window.localStorage.setItem(KEY, id);
  } catch {
    // Private mode can refuse the write. This visit still uses the choice.
  }
  for (const listener of listeners) listener();
}

export function subscribeChosen(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function serverChosen(): CharacterId | null {
  return null;
}

export function useChosen(): CharacterId | null {
  return useSyncExternalStore(subscribeChosen, readChosen, serverChosen);
}

export function activeCharacter(): CharacterId {
  if (typeof window !== "undefined") {
    const fromPath = characterFromPath(window.location.pathname);
    if (fromPath) return fromPath;
  }
  return readChosen() ?? "natsuki";
}
