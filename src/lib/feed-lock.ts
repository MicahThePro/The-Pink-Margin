import { useEffect } from "react";

/**
 * Keep the document itself from scrolling while the feed is open.
 * iOS Safari reloads the page when a downward swipe rubber-bands the document.
 * The feed moves with transforms, and the rating notes scroll in their own box.
 */
export function useFeedLock() {
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    root.classList.add("feed-lock");
    body.classList.add("feed-lock");

    let lastY = 0;
    const start = (event: TouchEvent) => {
      lastY = event.touches[0]?.clientY ?? 0;
    };
    const move = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch || event.touches.length !== 1) {
        event.preventDefault();
        return;
      }
      const dy = touch.clientY - lastY;
      const scroller = event.target instanceof Element ? event.target.closest("[data-feed-scroll]") : null;
      if (!(scroller instanceof HTMLElement)) {
        event.preventDefault();
        return;
      }
      const max = scroller.scrollHeight - scroller.clientHeight;
      if (max <= 0) {
        event.preventDefault();
        return;
      }
      if ((scroller.scrollTop <= 0 && dy > 0) || (scroller.scrollTop >= max - 1 && dy < 0)) {
        event.preventDefault();
      }
    };

    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchmove", move, { passive: false });
    return () => {
      root.classList.remove("feed-lock");
      body.classList.remove("feed-lock");
      document.removeEventListener("touchstart", start);
      document.removeEventListener("touchmove", move);
      window.scrollTo(0, scrollY);
    };
  }, []);
}
