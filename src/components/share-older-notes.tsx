import { useEffect } from "react";
import { shareOlderNotes } from "@/lib/publish-review";

export function ShareOlderNotes() {
  useEffect(() => {
    void shareOlderNotes();
  }, []);
  return null;
}
