import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const KEY = "pink-margin.heads-up.v2";

export function showNoteAgain() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Private mode can refuse the write. Reload anyway.
  }
  window.location.reload();
}

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function HeadsUp() {
  const [open, setOpen] = useState(false);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    setMount(el);
    if (!dismissed()) setOpen(true);
    return () => el.remove();
  }, []);

  useEffect(() => {
    if (!open || !mount) return;
    const blocked = [...document.body.children].filter((node) => node !== mount);
    for (const node of blocked) {
      if (node instanceof HTMLElement) node.inert = true;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus();
    return () => {
      for (const node of blocked) {
        if (node instanceof HTMLElement) node.inert = false;
      }
      document.body.style.overflow = previous;
    };
  }, [open, mount]);

  function close() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Private mode can refuse the write. Hide it for this visit anyway.
    }
    setOpen(false);
  }

  if (!open || !mount) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="heads-up-title"
        className="w-full max-w-md border border-line bg-card p-4"
      >
        <p id="heads-up-title" className="text-sm leading-5 text-ink">
          These stay off the explicit stuff, but a picture can still be uncomfortable or suggestive.
          I don't control that. Not every picture is of the character you picked, but most of them should be.
        </p>
        <button
          ref={buttonRef}
          type="button"
          onClick={close}
          className="mt-4 h-11 w-full rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp"
        >
          Got it
        </button>
      </div>
    </div>,
    mount,
  );
}
