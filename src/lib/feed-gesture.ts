/** Finger travel before a gesture picks an axis. */
const SLOP = 8;

export function axisLock(dx: number, dy: number): "x" | "y" | null {
  if (Math.hypot(dx, dy) < SLOP) return null;
  return Math.abs(dx) > Math.abs(dy) ? "x" : "y";
}

/** Finger moving up goes to the next picture. Finger moving down goes back. */
export function verticalCommit(dy: number, height: number): "next" | "prev" | null {
  const threshold = Math.min(84, Math.max(56, height * 0.08));
  if (dy <= -threshold) return "next";
  if (dy >= threshold) return "prev";
  return null;
}

/** Swipe left opens the rating screen. Swipe right closes it. */
export function horizontalCommit(dx: number, width: number, open: boolean): "open" | "close" | null {
  const threshold = Math.min(120, Math.max(48, width * 0.22));
  if (!open && dx <= -threshold) return "open";
  if (open && dx >= threshold) return "close";
  return null;
}

/**
 * Follow the finger, but resist a downward pull when there is no previous picture
 * so the page itself never takes that gesture.
 */
export function panLift(start: number, dy: number, height: number, canPrev: boolean): number {
  const raw = start + dy;
  if (!canPrev && raw > 0) return Math.min(height * 0.35, raw * 0.32);
  if (raw > height) return height + (raw - height) * 0.28;
  if (raw < -height) return -height + (raw + height) * 0.28;
  return raw;
}

/** Wheel down and Arrow Down match a swipe up: the next picture. */
export function wheelDirection(deltaY: number): "next" | "prev" | null {
  if (deltaY > 0) return "next";
  if (deltaY < 0) return "prev";
  return null;
}
