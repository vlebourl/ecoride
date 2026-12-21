import { useSyncExternalStore } from "react";

/** The same query as the `land:` variant in app.css: a phone held sideways. */
export const LANDSCAPE_PHONE_QUERY = "(orientation: landscape) and (max-height: 500px)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mql = window.matchMedia(LANDSCAPE_PHONE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function snapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(LANDSCAPE_PHONE_QUERY).matches;
}

/**
 * True while the phone is held sideways, matching the `land:` CSS variant. Lets
 * a component mount only in that layout (the ride cockpit) instead of being
 * rendered and hidden by CSS in portrait.
 */
export function useLandscapePhone(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
