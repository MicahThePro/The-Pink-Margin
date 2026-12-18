import { useEffect } from "react";
import { catchUp } from "@/lib/catch-up";

export function ShareOlderNotes() {
  useEffect(() => {
    void catchUp();
  }, []);
  return null;
}
