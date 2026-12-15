import { previewPathPrefix } from "@/lib/preview-path-prefix";

export function imageSrc(cdnUrl: string): string {
  const path = `/api/image?src=${encodeURIComponent(cdnUrl)}`;
  if (typeof window === "undefined") return path;
  const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
  return `${prefix ?? ""}${path}`;
}
