/**
 * Consumption the server assumes when the rider has not set a comparison car
 * (server/src/routes/trips.routes.ts, `profile?.consumptionL100 ?? 7`). Shown
 * in the « Comment c'est calculé ? » sheet (critique F50).
 */
export const DEFAULT_CONSUMPTION_L100 = 7;
