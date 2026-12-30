import { useCallback, useEffect, useRef } from "react";

// Brings an element into view the next time `content` changes after `revealNext()` was called.
// Examples sit above a long form, so on a phone their result would otherwise appear off screen.
export function useReveal(content: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!pending.current || !ref.current) return;
    pending.current = false;
    ref.current.scrollIntoView?.(); // smooth or not is decided in index.css
  }, [content]);

  const revealNext = useCallback(() => {
    pending.current = true;
  }, []);
  return { ref, revealNext };
}
