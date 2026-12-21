// Product/mode brand names — not translated.
export const MODE_LABELS = {
  eco: "EPAC",
  tour: "Tour",
  sport: "Sport",
  race: "Off-Road",
} as const satisfies Record<string, string>;

/**
 * One colour per mode, the same on every screen (critique F7: yellow meant
 * Off-Road on Mon vélo and EPAC on the trip screen).
 * - EPAC: green, the legal road mode, same as the app's primary.
 * - Off-Road: amber (warning), not road-legal in the EU.
 * - Auto: blue, the app switching between the two for you.
 * - Tour / Sport: neutral.
 */
export const MODE_FILL_CLASS = {
  eco: "bg-primary",
  tour: "bg-text",
  sport: "bg-text",
  race: "bg-warning",
} as const satisfies Record<keyof typeof MODE_LABELS, string>;

export const AUTO_COLOR_HEX = "#60A5FA";
