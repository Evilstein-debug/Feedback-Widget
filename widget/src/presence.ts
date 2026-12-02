import { useEffect, useRef, useState } from "preact/hooks";
import type { RefObject } from "preact";

/**
 * Minimal port of Radix's Presence: keeps an element mounted while its
 * `data-[state=closed]:animate-out` exit animation plays, then unmounts it.
 */
export function usePresence(open: boolean, ref: RefObject<HTMLElement>) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const el = ref.current;
    // Nothing to animate (or animations disabled): unmount right away.
    if (!el || getComputedStyle(el).animationName === "none") setMounted(false);
  }, [open]);

  const onAnimationEnd = (e: AnimationEvent) => {
    if (!open && e.target === e.currentTarget) setMounted(false);
  };

  return { isPresent: open || mounted, state: open ? "open" : "closed", onAnimationEnd } as const;
}

/** Stable per-instance id prefix (like React's useId). */
let idCounter = 0;
export function useId(prefix: string) {
  const id = useRef<string>();
  if (!id.current) id.current = `${prefix}-${++idCounter}`;
  return id.current;
}
