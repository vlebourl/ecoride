import type { Trip } from "@ecoride/shared/types";
import { formatMonthYear } from "@/lib/format-utils";

/** Stats lists this many trips; the rest are on the history page (critique F16). */
export const RECENT_TRIPS_LIMIT = 5;
export const TRIP_HISTORY_PATH = "/stats/history";

export interface TripMonthGroup {
  /** e.g. "décembre 2026", in the rider's timezone. */
  label: string;
  trips: Trip[];
}

/** Consecutive trips of the same month, keeping the input order (newest first). */
export function groupTripsByMonth(
  trips: readonly Trip[],
  timeZone?: string | null,
): TripMonthGroup[] {
  const groups: TripMonthGroup[] = [];
  for (const trip of trips) {
    const label = formatMonthYear(new Date(trip.startedAt), timeZone);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.trips.push(trip);
    } else {
      groups.push({ label, trips: [trip] });
    }
  }
  return groups;
}
