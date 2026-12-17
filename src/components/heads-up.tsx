import { useEffect, useState } from "react";

const KEY = "pink-margin.heads-up.v2";

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function HeadsUp() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!dismissed()) setOpen(true);
  }, []);

  function close() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Private mode can refuse the write. Hide it for this visit anyway.
    }
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-x-3 top-20 z-20 mx-auto max-w-md lg:inset-x-8 lg:right-auto">
      <div className="border border-line bg-card p-3">
        <p className="text-sm leading-5 text-ink">
          These stay off the explicit stuff, but a picture can still be uncomfortable or suggestive.
          I don't control that. Not every picture is of Natsuki, but most of them should be.
        </p>
        <button
          type="button"
          onClick={close}
          className="mt-3 h-11 w-full rounded-lg bg-stamp px-4 text-sm font-medium text-on-stamp"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
