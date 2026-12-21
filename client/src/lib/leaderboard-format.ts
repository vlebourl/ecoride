/**
 * Pure helpers for the Commu (leaderboard) page: how a score reads in each
 * category, which entries are visible, and which chart ticks to draw.
 * Kept out of the component files so they can be unit-tested and shared.
 */
import type { LeaderboardCategory, StatsPeriod } from "@ecoride/shared/api-contracts";
import type { TranslationKey } from "@/i18n/locales/fr";
import type { TranslateFn } from "@/i18n/provider";
import { fmt, fmtMoney } from "@/lib/format-number";

export const LEADERBOARD_CATEGORIES: LeaderboardCategory[] = [
  "co2",
  "streak",
  "trips",
  "speed",
  "money",
  "distance",
];

export const CATEGORY_LABEL_KEYS: Record<LeaderboardCategory, TranslationKey> = {
  co2: "leaderboard.category.co2",
  streak: "leaderboard.category.streak",
  trips: "leaderboard.category.trips",
  speed: "leaderboard.category.speed",
  money: "leaderboard.category.money",
  distance: "leaderboard.category.distance",
};

export const CATEGORY_UNIT_KEYS: Record<LeaderboardCategory, TranslationKey> = {
  co2: "leaderboard.unit.co2",
  streak: "leaderboard.unit.streak",
  trips: "leaderboard.unit.trips",
  speed: "leaderboard.unit.speed",
  money: "leaderboard.unit.money",
  distance: "leaderboard.unit.distance",
};

/** Singular unit, for categories whose unit is a counted noun. */
const CATEGORY_UNIT_ONE_KEYS: Partial<Record<LeaderboardCategory, TranslationKey>> = {
  streak: "leaderboard.unitOne.streak",
  trips: "leaderboard.unitOne.trips",
};

const CATEGORY_DIGITS: Record<LeaderboardCategory, number> = {
  co2: 1,
  streak: 0,
  trips: 0,
  speed: 0,
  money: 2,
  distance: 1,
};

/** "12,4 kg", "5 jours d'affilée", "1 trajet", "38,50 €". */
export function formatScore(category: LeaderboardCategory, value: number, t: TranslateFn): string {
  const v = Number(value);
  if (category === "money") return fmtMoney(v);
  const oneKey = CATEGORY_UNIT_ONE_KEYS[category];
  const unit = oneKey && Math.round(v) === 1 ? t(oneKey) : t(CATEGORY_UNIT_KEYS[category]);
  return `${fmt(v, CATEGORY_DIGITS[category])} ${unit}`;
}

/** Empty-state title, per period. */
export const EMPTY_TITLE_KEYS: Record<StatsPeriod, TranslationKey> = {
  day: "leaderboard.empty.title.week",
  week: "leaderboard.empty.title.week",
  month: "leaderboard.empty.title.month",
  year: "leaderboard.empty.title.all",
  all: "leaderboard.empty.title.all",
};

/** How many ranks are listed before the rest is collapsed. */
export const VISIBLE_RANKS = 10;

export interface RankingSplit<T> {
  podium: T[];
  list: T[];
  hiddenCount: number;
  /** The current user's entry when it sits in the collapsed part of the list. */
  ownHidden: T | null;
}

export function splitRanking<T extends { userId: string }>(
  entries: T[],
  currentUserId: string | undefined,
  expanded: boolean,
  visible = VISIBLE_RANKS,
): RankingSplit<T> {
  const podium = entries.slice(0, 3);
  const end = expanded ? entries.length : Math.min(entries.length, visible);
  const list = entries.slice(3, Math.max(3, end));
  const hiddenCount = entries.length - Math.max(3, end);
  const ownIndex = currentUserId ? entries.findIndex((e) => e.userId === currentUserId) : -1;
  const ownHidden = ownIndex >= Math.max(3, end) ? entries[ownIndex]! : null;
  return { podium, list, hiddenCount, ownHidden };
}

/**
 * At most `max` evenly spaced values, always keeping the first and the last,
 * so axis labels never collide.
 */
export function pickTicks<T>(values: T[], max: number): T[] {
  if (values.length <= max) return values;
  if (max <= 1) return values.slice(0, 1);
  const step = (values.length - 1) / (max - 1);
  const picked: T[] = [];
  for (let i = 0; i < max; i++) {
    picked.push(values[Math.round(i * step)]!);
  }
  return picked;
}

/** Most x-axis labels per period at phone width. */
export const MAX_X_TICKS: Record<StatsPeriod, number> = {
  day: 4,
  week: 7,
  month: 5,
  year: 6,
  all: 6,
};
