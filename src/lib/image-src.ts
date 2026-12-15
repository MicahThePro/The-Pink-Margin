import { previewPathPrefix } from "@/lib/preview-path-prefix";

function apiOrigin(): string {
  const raw = import.meta.env.VITE_API_ORIGIN;
  if (!raw) return "";
  return raw.replace(/\/$/, "");
}

export function imageSrc(cdnUrl: string): string {
  const origin = apiOrigin();
  const path = `${origin}/api/image?src=${encodeURIComponent(cdnUrl)}`;
  if (origin || typeof window === "undefined") return path;
  const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
  return `${prefix ?? ""}${path}`;
}
