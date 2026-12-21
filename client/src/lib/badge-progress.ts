import { BADGES, type Achievement, type BadgeId } from "@ecoride/shared/types";
import type { TranslationKey } from "@/i18n/locales/fr";
import { fmt, fmtMoney } from "@/lib/format-number";

/**
 * Badge progress the client can compute from the all-time summary (critique F4).
 * Only badges whose criterion is a plain cumulative total are listed: the
 * others (records, habits, months, goals, speed) depend on per-trip data the
 * summary does not carry, so they show no progress.
 *
 * Keep the targets aligned with BADGE_THRESHOLDS in server/src/lib/badges.ts.
 */
export type BadgeMetric = "trips" | "km" | "co2" | "fuel" | "money" | "streak";

export interface BadgeProgressStats {
  tripCount: number;
  totalDistanceKm: number;
  totalCo2SavedKg: number;
  totalFuelSavedL: number;
  totalMoneySavedEur: number;
  /**
   * Badges streak_* use the longest streak ever, not the current one. Absent
   * (the profile endpoint does not send it) → no progress for those badges.
   */
  longestStreak?: number;
}

const TARGETS: Partial<Record<BadgeId, { metric: BadgeMetric; target: number }>> = {
  first_trip: { metric: "trips", target: 1 },
  trips_10: { metric: "trips", target: 10 },
  trips_50: { metric: "trips", target: 50 },
  trips_100: { metric: "trips", target: 100 },
  trips_250: { metric: "trips", target: 250 },
  trips_500: { metric: "trips", target: 500 },
  km_100: { metric: "km", target: 100 },
  km_500: { metric: "km", target: 500 },
  km_1000: { metric: "km", target: 1000 },
  km_2500: { metric: "km", target: 2500 },
  km_5000: { metric: "km", target: 5000 },
  km_10000: { metric: "km", target: 10000 },
  co2_10kg: { metric: "co2", target: 10 },
  co2_100kg: { metric: "co2", target: 100 },
  co2_250kg: { metric: "co2", target: 250 },
  co2_500kg: { metric: "co2", target: 500 },
  co2_1t: { metric: "co2", target: 1000 },
  fuel_25l: { metric: "fuel", target: 25 },
  fuel_50l: { metric: "fuel", target: 50 },
  fuel_100l: { metric: "fuel", target: 100 },
  fuel_250l: { metric: "fuel", target: 250 },
  money_100: { metric: "money", target: 100 },
  money_250: { metric: "money", target: 250 },
  money_500: { metric: "money", target: 500 },
  money_1000: { metric: "money", target: 1000 },
  streak_3: { metric: "streak", target: 3 },
  streak_7: { metric: "streak", target: 7 },
  streak_14: { metric: "streak", target: 14 },
  streak_30: { metric: "streak", target: 30 },
  streak_60: { metric: "streak", target: 60 },
};

const METRIC_VALUE: Record<BadgeMetric, (s: BadgeProgressStats) => number> = {
  trips: (s) => s.tripCount,
  km: (s) => s.totalDistanceKm,
  co2: (s) => s.totalCo2SavedKg,
  fuel: (s) => s.totalFuelSavedL,
  money: (s) => s.totalMoneySavedEur,
  streak: (s) => s.longestStreak ?? Number.NaN,
};

export interface BadgeProgress {
  metric: BadgeMetric;
  current: number;
  target: number;
  /** 0..1 */
  ratio: number;
}

export function badgeProgress(
  id: BadgeId,
  stats: BadgeProgressStats | undefined,
): BadgeProgress | null {
  const def = TARGETS[id];
  if (!def || !stats) return null;
  const raw = METRIC_VALUE[def.metric](stats);
  if (def.metric === "streak" && stats.longestStreak === undefined) return null;
  const current = Math.max(0, Math.min(Number.isFinite(raw) ? raw : 0, def.target));
  return { metric: def.metric, current, target: def.target, ratio: current / def.target };
}

/** The translation keys of a badge's name and unlock criterion (critique F20). */
export function badgeNameKey(id: BadgeId): TranslationKey {
  return `badges.name.${id}` as TranslationKey;
}

export function badgeExplainKey(id: BadgeId): TranslationKey {
  return `badges.explain.${id}` as TranslationKey;
}

/** Where the full badge grid lives (critique F3): Stats, scrolled to its badge section. */
export const ALL_BADGES_ANCHOR = "badges";
export const ALL_BADGES_HREF = `/stats#${ALL_BADGES_ANCHOR}`;

/** A badge counts as new for a week after it was unlocked (critique F49). */
export const NEW_BADGE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function isNewBadge(unlockedAt: string | undefined, now: number = Date.now()): boolean {
  if (!unlockedAt) return false;
  const at = Date.parse(unlockedAt);
  if (!Number.isFinite(at)) return false;
  return now - at >= 0 && now - at < NEW_BADGE_WINDOW_MS;
}

/**
 * Order for one category: unlocked badges first (catalog order), then locked
 * ones nearest to unlock first, then locked ones without computable progress
 * (catalog order). Sort is stable, so catalog order breaks ties.
 */
export function sortBadges(
  ids: readonly BadgeId[],
  unlocked: ReadonlySet<BadgeId>,
  stats: BadgeProgressStats | undefined,
): BadgeId[] {
  const rank = (id: BadgeId): number => {
    if (unlocked.has(id)) return 2;
    const progress = badgeProgress(id, stats);
    return progress ? progress.ratio : -1;
  };
  return [...ids].sort((a, b) => rank(b) - rank(a));
}

/** The `count` locked badges closest to unlock, among those with computable progress. */
export function nextBadges(
  achievements: readonly Pick<Achievement, "badgeId">[],
  stats: BadgeProgressStats | undefined,
  count = 3,
): { id: BadgeId; progress: BadgeProgress }[] {
  const unlocked = new Set(achievements.map((a) => a.badgeId));
  const candidates: { id: BadgeId; progress: BadgeProgress }[] = [];
  for (const id of Object.keys(BADGES) as BadgeId[]) {
    if (unlocked.has(id)) continue;
    const progress = badgeProgress(id, stats);
    if (progress && progress.ratio < 1) candidates.push({ id, progress });
  }
  return candidates.sort((a, b) => b.progress.ratio - a.progress.ratio).slice(0, count);
}

/** Badges unlocked within the "new" window, most recent first. */
export function recentBadges(
  achievements: readonly Pick<Achievement, "badgeId" | "unlockedAt">[],
  now: number = Date.now(),
): BadgeId[] {
  return achievements
    .filter((a) => a.badgeId in BADGES && isNewBadge(a.unlockedAt, now))
    .sort((a, b) => Date.parse(b.unlockedAt) - Date.parse(a.unlockedAt))
    .map((a) => a.badgeId);
}

const UNIT: Record<Exclude<BadgeMetric, "money" | "streak">, string> = {
  trips: "",
  km: " km",
  co2: " kg",
  fuel: " L",
};

/**
 * "312 / 500 km", "38 € / 100 €", "4 / 7 j". The current value is floored so a
 * badge one decimal short never reads "500 / 500".
 */
export function formatBadgeProgress(progress: BadgeProgress, daysUnit: string): string {
  const current = Math.floor(progress.current);
  if (progress.metric === "money") {
    return `${fmtMoney(current, 0)} / ${fmtMoney(progress.target, 0)}`;
  }
  const unit = progress.metric === "streak" ? ` ${daysUnit}` : UNIT[progress.metric];
  return `${fmt(current, 0)} / ${fmt(progress.target, 0)}${unit}`;
}
