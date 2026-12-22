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
  /**
   * Riding sideways: the cockpit replaces the header, the dashboard and the
   * ride controls. With the Super73 connected it takes the map's place too;
   * without it, the map keeps a column on the left. Portrait keeps them all.
   */
  cockpit: boolean;
  /** Appended to everything the cockpit replaces: hidden sideways when it shows. */
  cockpitHideClass: string;
  /** Where the cockpit sits in the trip grid. */
  cockpitClass: string;
  /** The ride map: hidden by the bike cockpit, a framed column beside the other. */
  trackingMapClass: string;
  /** The trip grid: the cockpit without the bike gives the map what it leaves. */
  gridClass: string;
  /** The top panel (dashboard); hidden sideways when the cockpit shows. */
  topPanelClass: string;
}

const IDLE_MAP = "relative min-h-0 flex-1 land:col-start-1 land:row-span-2 land:row-start-1";
const TOP_PANEL =
  "contents land:col-start-3 land:row-start-1 land:flex land:min-h-0 land:flex-col land:overflow-y-auto";
const TRACKING_MAP =
  "relative min-h-0 flex-1 overflow-hidden land:col-start-1 land:row-span-2 land:row-start-1";
const GRID = "flex min-h-0 flex-1 flex-col land:grid land:grid-rows-[minmax(0,1fr)_auto]";
const BOTTOM_PANEL =
  "contents land:flex land:max-h-[calc(100dvh_-_4rem)] land:flex-col land:overflow-y-auto";

export function tripLayout(
  uiState: "idle" | "tracking" | "stopped" | "manual",
  gpsTracking: boolean,
  super73Enabled: boolean | undefined,
  super73Connected = false,
  landscapePhone = false,
): TripLayout {
  const bikeCardShown = uiState === "idle" && !!super73Enabled;
  const manual = uiState === "manual";
  const cockpit = uiState === "tracking" && landscapePhone;
  const bikeCockpit = cockpit && super73Connected;
  const minimalCockpit = cockpit && !super73Connected;
  return {
    cockpit,
    cockpitHideClass: cockpit ? " land:hidden" : "",
    cockpitClass: bikeCockpit
      ? "col-span-3 col-start-1 row-span-2 row-start-1 flex"
      : "col-start-2 row-span-2 row-start-1 flex pl-0",
    trackingMapClass: bikeCockpit
      ? `${TRACKING_MAP} land:hidden`
      : minimalCockpit
        ? `${TRACKING_MAP} land:my-2 land:ml-2 land:rounded-2xl land:border land:border-surface-highest`
        : TRACKING_MAP,
    // Without the bike the speedometer is as tall as the screen and its column
    // about 10rem wider; the map takes the rest.
    gridClass: minimalCockpit
      ? `${GRID} land:grid-cols-[minmax(12rem,1fr)_min(calc(100dvh_+_10rem),70%)]`
      : `${GRID} land:grid-cols-[minmax(0,1fr)_auto_minmax(19rem,46%)]`,
    topPanelClass: cockpit ? "contents land:hidden" : TOP_PANEL,
    lockSwipe: uiState === "tracking" || gpsTracking,
    bikeCardShown,
    headerBatteryClass: `rounded-lg active:scale-95${bikeCardShown ? " land:hidden" : ""}`,
    idleMapClass: manual ? `${IDLE_MAP} land:hidden` : IDLE_MAP,
    bottomPanelClass: manual
      ? `${BOTTOM_PANEL} land:col-span-3 land:col-start-1 land:row-span-2 land:row-start-1`
      : `${BOTTOM_PANEL} land:col-start-3 land:row-start-2 land:justify-end-safe`,
  };
}
