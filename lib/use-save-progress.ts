import { useCallback, useEffect, useRef } from "react";

const SAVE_DELAY_MS = 1500;

// Tells the server where the reader has got to in a chapter, once they have
// stayed on a page for a moment. A save still waiting when they leave is
// sent then, not dropped. `url` null (signed out) saves nothing. For a
// component that is made afresh for each chapter.
export function useSaveProgress(url: string | null, page: number, completed: boolean): void {
  const pending = useRef<string | null>(null);

  const flush = useCallback(() => {
    if (!url || pending.current === null) return;
    const body = pending.current;
    pending.current = null;
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {
      // a missed save only means resuming a little earlier
    });
  }, [url]);

  useEffect(() => {
    pending.current = JSON.stringify({ page, completed });
    const timer = window.setTimeout(flush, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [page, completed, flush]);

  useEffect(() => {
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);
}
