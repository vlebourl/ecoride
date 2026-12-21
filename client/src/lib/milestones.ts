import type { TranslationKey } from "@/i18n/locales/fr";
import { fmt, fmtMoney } from "@/lib/format-number";

export interface Milestone {
  value: number;
  labelKey: TranslationKey;
}

// --- Milestone data ---
// Money: subjective price comparisons (approximate French prices 2024)
export const MONEY_MILESTONES: Milestone[] = [
  { value: 5, labelKey: "dashboard.milestones.money.coffee" },
  { value: 15, labelKey: "dashboard.milestones.money.cinema" },
  { value: 30, labelKey: "dashboard.milestones.money.restaurant" },
  { value: 75, labelKey: "dashboard.milestones.money.fuelTank" },
  { value: 150, labelKey: "dashboard.milestones.money.bikeService" },
  { value: 300, labelKey: "dashboard.milestones.money.weekendFrance" },
  { value: 750, labelKey: "dashboard.milestones.money.usedBike" },
  { value: 1500, labelKey: "dashboard.milestones.money.ebike" },
  { value: 3000, labelKey: "dashboard.milestones.money.sunVacation" },
  { value: 5000, labelKey: "dashboard.milestones.money.yearlyTransport" },
  { value: 10000, labelKey: "dashboard.milestones.money.savedCar" },
];
// KM: real distances (road: Google Maps, flight: great circle)
export const KM_MILESTONES: Milestone[] = [
  { value: 10, labelKey: "dashboard.milestones.km.firstRide" },
  { value: 100, labelKey: "dashboard.milestones.km.hundred" },
  { value: 500, labelKey: "dashboard.milestones.km.parisLyon" },
  { value: 1000, labelKey: "dashboard.milestones.km.parisBarcelona" },
  { value: 2500, labelKey: "dashboard.milestones.km.parisIstanbul" },
  { value: 3500, labelKey: "dashboard.milestones.km.tourDeFrance" },
  { value: 6000, labelKey: "dashboard.milestones.km.parisNewYork" },
  { value: 10000, labelKey: "dashboard.milestones.km.quarterEarth" },
  { value: 40000, labelKey: "dashboard.milestones.km.aroundWorld" },
];

// CO2: car equivalents (ADEME: 7 L/100km × 2.31 kg/L = 0.162 kg/km)
// Aviation: DGAC emission factors per passenger
export const CO2_MILESTONES: Milestone[] = [
  { value: 5, labelKey: "dashboard.milestones.co2.airportTrip" },
  { value: 20, labelKey: "dashboard.milestones.co2.parisRouen" },
  { value: 50, labelKey: "dashboard.milestones.co2.parisRennes" },
  { value: 75, labelKey: "dashboard.milestones.co2.parisLyonCar" },
  { value: 150, labelKey: "dashboard.milestones.co2.flightGeneva" },
  { value: 250, labelKey: "dashboard.milestones.co2.flightRome" },
  { value: 500, labelKey: "dashboard.milestones.co2.flightMarrakech" },
  { value: 1000, labelKey: "dashboard.milestones.co2.oneTonne" },
  { value: 1500, labelKey: "dashboard.milestones.co2.flightNewYork" },
  { value: 2500, labelKey: "dashboard.milestones.co2.flightJohannesburg" },
  { value: 5000, labelKey: "dashboard.milestones.co2.frenchFootprint" },
  { value: 10000, labelKey: "dashboard.milestones.co2.tenTonnes" },
];

export interface MilestoneProgress {
  target: number;
  labelKey: TranslationKey;
  /** current ÷ target, 0..1: the same ratio the "current / target" label reads (critique F1). */
  progress: number;
  reached: boolean;
}

/**
 * The next milestone above `current`, with progress drawn from zero so the bar
 * matches its "current / target" label. Past the last milestone, the last one
 * is shown as reached.
 */
export function getNextMilestone(current: number, milestones: Milestone[]): MilestoneProgress {
  const next = milestones.find((m) => m.value > current);
  if (!next) {
    const last = milestones[milestones.length - 1]!;
    return { target: last.value, labelKey: last.labelKey, progress: 1, reached: true };
  }
  const progress = next.value > 0 ? Math.max(0, current) / next.value : 0;
  return {
    target: next.value,
    labelKey: next.labelKey,
    progress: Math.min(progress, 1),
    reached: false,
  };
}

export type MilestoneKind = "money" | "km" | "kg";

/**
 * "38,50 € / 75 €", "312,4 / 500 km"; a reached last milestone reads its target
 * alone. Money always goes through fmtMoney (critique F26).
 */
export function milestoneValueLabel(
  current: number,
  milestone: MilestoneProgress,
  kind: MilestoneKind,
): string {
  if (kind === "money") {
    return milestone.reached
      ? fmtMoney(milestone.target, 0)
      : `${fmtMoney(current)} / ${fmtMoney(milestone.target, 0)}`;
  }
  return milestone.reached
    ? `${fmt(milestone.target, 0)} ${kind}`
    : `${fmt(current, 1)} / ${fmt(milestone.target, 0)} ${kind}`;
}
