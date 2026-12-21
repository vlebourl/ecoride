/** Below this the rider should plan a charge; above it the battery reads as fine. */
export const BATTERY_LOW_PERCENT = 30;
/** Below this the battery is critical: red, warning icon. */
export const BATTERY_CRITICAL_PERCENT = 15;

export type BatteryTone = "ok" | "low" | "critical";

export function batteryTone(percent: number): BatteryTone {
  if (percent < BATTERY_CRITICAL_PERCENT) return "critical";
  if (percent < BATTERY_LOW_PERCENT) return "low";
  return "ok";
}

/** Text colour per tone, shared by the header chip and the ride tile. */
export const BATTERY_TEXT_CLASS: Record<BatteryTone, string> = {
  ok: "text-primary-light",
  low: "text-warning",
  critical: "text-danger",
};

/** The same colours as SVG fills, for the sideways cockpit's battery dial. */
export const BATTERY_FILL_CLASS: Record<BatteryTone, string> = {
  ok: "fill-primary-light",
  low: "fill-warning",
  critical: "fill-danger",
};
