import { useEffect, useState } from "react";

/**
 * The element's current height in CSS px, kept up to date; null while there is
 * no element. Takes the element itself (from a callback ref kept in state), so
 * an element that mounts later, like the tracking map, is still measured.
 */
export function useElementHeight(el: HTMLElement | null): number | null {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    if (!el) return;
    const measure = () => setHeight(Math.round(el.getBoundingClientRect().height));
    if (typeof ResizeObserver === "undefined") {
      measure();
      return;
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return el ? height : null;
}
