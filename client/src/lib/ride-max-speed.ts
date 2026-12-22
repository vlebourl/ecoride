/**
 * Top speed of the ride in progress, for the cockpit without the bike.
 *
 * Kept outside React so it survives the trip page remounting (the phone turned
 * sideways and back, another tab opened mid-ride). Keyed by the tracking
 * session, so a new ride starts from nothing. Only speeds seen while the ride
 * counts are kept: a pause or a stop adds nothing. Not persisted: after a
 * reload the top speed starts again from the next reading.
 */
let current: { session: string; maxKmh: number } | null = null;

/** Records a speed and returns the ride's top speed so far (null before any). */
export function recordRideSpeed(
  session: string | null,
  speedKmh: number | null,
  ride: { isTracking: boolean; isPaused: boolean },
): number | null {
  if (!session) return null;
  const counting = ride.isTracking && !ride.isPaused;
  if (current?.session !== session) current = { session, maxKmh: 0 };
  if (counting && speedKmh != null && speedKmh > current.maxKmh) current.maxKmh = speedKmh;
  return current.maxKmh > 0 ? current.maxKmh : null;
}

export function resetRideMaxSpeed(): void {
  current = null;
}
