/**
 * Layout switches of the trip screen that depend on its state, kept out of
 * TripPage so its render stays readable.
 */
export interface TripLayout {
  /** A ride is running or paused: sideways swipes must not change tab (F38). */
  lockSwipe: boolean;
  /** Before a ride, sideways: the bike card shows battery and range (F19). */
  bikeCardShown: boolean;
  /** The header battery chip; hidden sideways when the bike card says it (F40). */
  headerBatteryClass: string;
  /** The idle map; hidden sideways during manual entry (F44). */
  idleMapClass: string;
  /** The bottom panel; takes the whole width sideways during manual entry (F44). */
  bottomPanelClass: string;
}

const IDLE_MAP = "relative min-h-0 flex-1 land:col-start-1 land:row-span-2 land:row-start-1";
const BOTTOM_PANEL =
  "contents land:flex land:max-h-[calc(100dvh_-_4rem)] land:flex-col land:overflow-y-auto";

export function tripLayout(
  uiState: "idle" | "tracking" | "stopped" | "manual",
  gpsTracking: boolean,
  super73Enabled: boolean | undefined,
): TripLayout {
  const bikeCardShown = uiState === "idle" && !!super73Enabled;
  const manual = uiState === "manual";
  return {
    lockSwipe: uiState === "tracking" || gpsTracking,
    bikeCardShown,
    headerBatteryClass: `rounded-lg active:scale-95${bikeCardShown ? " land:hidden" : ""}`,
    idleMapClass: manual ? `${IDLE_MAP} land:hidden` : IDLE_MAP,
    bottomPanelClass: manual
      ? `${BOTTOM_PANEL} land:col-span-3 land:col-start-1 land:row-span-2 land:row-start-1`
      : `${BOTTOM_PANEL} land:col-start-3 land:row-start-2 land:justify-end-safe`,
  };
}
