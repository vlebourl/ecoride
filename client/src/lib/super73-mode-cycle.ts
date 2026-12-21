/** What the trip's mode button selects: a fixed mode, or auto (switch by speed). */
export type TripModeSelection = "eco" | "race" | "auto";

/** The cycle order of the trip's mode button: EPAC → Off-Road → Auto → EPAC. */
export function nextTripModeSelection(current: TripModeSelection): TripModeSelection {
  return current === "eco" ? "race" : current === "race" ? "auto" : "eco";
}

/** The selection one tap of the cycle button lands on. Assist 3 (EPAC enforcement) skips auto. */
export function nextCycleSelection(
  current: TripModeSelection,
  assist: number | null | undefined,
): TripModeSelection {
  const next = nextTripModeSelection(current);
  return next === "auto" && assist === 3 ? nextTripModeSelection(next) : next;
}
