/**
 * Shortest trip the app lets the rider save (10 m). Below it, Enregistrer is
 * disabled and the sheet says how far is left to go (critique F42).
 */
export const MIN_SAVABLE_TRIP_KM = 0.01;

/** Metres still to ride before a trip of `distanceKm` can be saved; 0 once it can. */
export function metresLeftToSave(distanceKm: number): number {
  // Rounded to the millimetre first: (0.01 - 0.004) * 1000 is 6.000000000000001.
  const left = Math.round((MIN_SAVABLE_TRIP_KM - distanceKm) * 1e6) / 1000;
  return left > 0 ? Math.ceil(left) : 0;
}

export function canSaveTrip(distanceKm: number): boolean {
  return distanceKm >= MIN_SAVABLE_TRIP_KM;
}
