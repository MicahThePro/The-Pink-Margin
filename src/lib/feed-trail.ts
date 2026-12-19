export type Marked<T> = {
  item: T;
  rejected: boolean;
};

export type Trail<T> = {
  back: Marked<T>[];
  forward: Marked<T>[];
  current: Marked<T> | null;
};

function clean<T>(items: Marked<T>[]): Marked<T>[] {
  return items.filter((item) => !item.rejected);
}

/**
 * Step toward a newer picture.
 * A rejected current is not stored on the back trail.
 * `fetch` means the forward trail was empty, so the caller still has to get a new picture.
 */
export function trailForward<T>(trail: Trail<T>): Trail<T> & { fetch: boolean } {
  const back = clean(trail.back);
  const forward = clean(trail.forward);
  const ahead = forward.pop();
  if (ahead) {
    if (trail.current && !trail.current.rejected) back.push(trail.current);
    return { back, forward, current: ahead, fetch: false };
  }
  return { back, forward, current: trail.current, fetch: true };
}

/** Keep the picture we just left, then show the one that was fetched. */
export function trailAccept<T>(trail: Trail<T>, fetched: Marked<T>): Trail<T> {
  const back = clean(trail.back);
  if (trail.current && !trail.current.rejected) back.push(trail.current);
  return { back, forward: [], current: fetched };
}

/** Step back. The picture you leave waits on the forward trail, draft and all. */
export function trailBack<T>(trail: Trail<T>): Trail<T> & { moved: boolean } {
  const back = clean(trail.back);
  const forward = clean(trail.forward);
  const prev = back.pop();
  if (!prev) return { back, forward, current: trail.current, moved: false };
  if (trail.current && !trail.current.rejected) forward.push(trail.current);
  return { back, forward, current: prev, moved: true };
}

/**
 * Drop the current picture without putting it behind you.
 * If something is already waiting ahead, land on that. Otherwise the caller fetches.
 */
export function trailHide<T>(trail: Trail<T>): Trail<T> & { fetch: boolean } {
  const stepped = trailForward({
    back: trail.back,
    forward: trail.forward,
    current: trail.current ? { ...trail.current, rejected: true } : null,
  });
  if (stepped.fetch) return { ...stepped, current: null };
  return stepped;
}
