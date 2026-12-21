import { useState } from "react";

/**
 * Bike reading for the ride tile. `stale` means the link dropped mid-trip and
 * these are the last values the bike sent (shown dimmed, never as live).
 */
export interface TrackingBikeReading {
  batteryPercent: number;
  rangeKm: number | null;
  rangeLearned: boolean;
  stale: boolean;
}

interface Input {
  /** A trip is being recorded. */
  tracking: boolean;
  /** The Super73 link is up right now. */
  connected: boolean;
  batteryPercent: number | null;
  rangeKm: number | null;
  rangeLearned: boolean;
}

interface Result {
  /** Battery tile content: live while connected, last values once the link drops mid-trip. */
  reading: TrackingBikeReading | null;
  /** The bike was connected during this trip and no longer is. */
  lost: boolean;
}

/**
 * useSuper73 clears battery and range the moment the link drops, which made the
 * whole bike panel vanish mid-ride with nothing saying why. This keeps the last
 * reading the bike sent and flags the loss, for as long as the trip runs.
 *
 * State is adjusted during render (React's "storing information from previous
 * renders" pattern) rather than in an effect, so the tile never shows a frame
 * without a value between the drop and the stale reading.
 */
export function useRideBikeReading({
  tracking,
  connected,
  batteryPercent,
  rangeKm,
  rangeLearned,
}: Input): Result {
  const [last, setLast] = useState<Omit<TrackingBikeReading, "stale"> | null>(null);
  const [seenThisTrip, setSeenThisTrip] = useState(false);

  const live = connected && batteryPercent != null;
  if (
    live &&
    (last?.batteryPercent !== batteryPercent ||
      last.rangeKm !== rangeKm ||
      last.rangeLearned !== rangeLearned)
  ) {
    setLast({ batteryPercent, rangeKm, rangeLearned });
  }
  if (tracking && connected && !seenThisTrip) setSeenThisTrip(true);
  if (!tracking && seenThisTrip) setSeenThisTrip(false);

  const lost = tracking && seenThisTrip && !connected;

  if (live) {
    return { reading: { batteryPercent, rangeKm, rangeLearned, stale: false }, lost: false };
  }
  if (lost && last) return { reading: { ...last, stale: true }, lost };
  return { reading: null, lost };
}
