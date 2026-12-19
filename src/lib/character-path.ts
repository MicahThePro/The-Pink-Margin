import { isCharacter, type CharacterId } from "@/lib/character";

export function stripBase(pathname: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  let path = pathname;
  if (base && (path === base || path.startsWith(`${base}/`))) {
    path = path.slice(base.length) || "/";
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path || "/";
}

export function characterFromPath(pathname: string): CharacterId | null {
  const path = stripBase(pathname);
  const first = path.split("/").filter(Boolean)[0];
  return isCharacter(first) ? first : null;
}

export function feedPath(character: CharacterId): "/natsuki" | "/gojo" {
  return character === "gojo" ? "/gojo" : "/natsuki";
}

export function shelfPath(character: CharacterId): "/natsuki/shelf" | "/gojo/shelf" {
  return character === "gojo" ? "/gojo/shelf" : "/natsuki/shelf";
}
