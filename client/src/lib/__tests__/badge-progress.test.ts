import { describe, expect, it } from "vitest";
import { BADGES, type BadgeId } from "@ecoride/shared/types";
import {
  badgeProgress,
  formatBadgeProgress,
  isNewBadge,
  nextBadges,
  recentBadges,
  sortBadges,
  NEW_BADGE_WINDOW_MS,
} from "../badge-progress";
import { frBadges } from "@/i18n/locales/badges.fr";
import { enBadges } from "@/i18n/locales/badges.en";
import { setNumberLocale } from "../format-number";

const stats = {
  tripCount: 8,
  totalDistanceKm: 312.4,
  totalCo2SavedKg: 48.2,
  totalFuelSavedL: 20.9,
  totalMoneySavedEur: 38.5,
  longestStreak: 4,
};

describe("badgeProgress", () => {
  it("computes cumulative progress, capped at the target", () => {
    expect(badgeProgress("km_500", stats)).toEqual({
      metric: "km",
      current: 312.4,
      target: 500,
      ratio: 312.4 / 500,
    });
    expect(badgeProgress("trips_10", stats)?.ratio).toBeCloseTo(0.8);
    expect(badgeProgress("km_100", stats)?.ratio).toBe(1);
  });

  it("uses the longest streak, and gives no progress when it is unknown", () => {
    expect(badgeProgress("streak_7", stats)?.current).toBe(4);
    const { longestStreak: _omit, ...withoutStreak } = stats;
    expect(badgeProgress("streak_7", withoutStreak)).toBeNull();
  });

  it("returns null for criteria the summary cannot measure, or without stats", () => {
    expect(badgeProgress("early_bird", stats)).toBeNull();
    expect(badgeProgress("trip_25", stats)).toBeNull();
    expect(badgeProgress("km_500", undefined)).toBeNull();
  });
});

describe("sortBadges", () => {
  it("puts unlocked first, then locked nearest to unlock, then unmeasurable ones", () => {
    const ids: BadgeId[] = ["first_trip", "trips_10", "trips_50", "trips_100", "early_bird"];
    const sorted = sortBadges(ids, new Set<BadgeId>(["first_trip"]), stats);
    expect(sorted).toEqual(["first_trip", "trips_10", "trips_50", "trips_100", "early_bird"]);

    const mixed: BadgeId[] = ["early_bird", "km_10000", "km_500", "km_1000"];
    expect(sortBadges(mixed, new Set(), stats)).toEqual([
      "km_500",
      "km_1000",
      "km_10000",
      "early_bird",
    ]);
  });
});

describe("nextBadges", () => {
  it("lists the three locked badges closest to unlock", () => {
    const next = nextBadges(
      [{ badgeId: "first_trip" }, { badgeId: "km_100" }, { badgeId: "co2_10kg" }],
      stats,
    );
    // 20,9 / 25 L = 84 %, 8 / 10 trips = 80 %, 312 / 500 km = 62 %, then 4 / 7 days = 57 %.
    expect(next.map((n) => n.id)).toEqual(["fuel_25l", "trips_10", "km_500"]);
  });

  it("skips badges whose threshold is reached but not yet awarded", () => {
    const next = nextBadges([], stats, 46);
    expect(next.map((n) => n.id)).not.toContain("km_100");
  });
});

describe("new badges", () => {
  const now = Date.parse("2026-12-21T10:00:00Z");

  it("flags a badge for seven days after unlock", () => {
    expect(isNewBadge("2026-12-20T10:00:00Z", now)).toBe(true);
    expect(isNewBadge(new Date(now - NEW_BADGE_WINDOW_MS - 1).toISOString(), now)).toBe(false);
    expect(isNewBadge(undefined, now)).toBe(false);
  });

  it("lists recent badges most recent first", () => {
    expect(
      recentBadges(
        [
          { badgeId: "first_trip", unlockedAt: "2026-12-15T10:00:00Z" },
          { badgeId: "trips_10", unlockedAt: "2026-12-20T10:00:00Z" },
          { badgeId: "km_100", unlockedAt: "2026-11-01T10:00:00Z" },
        ],
        now,
      ),
    ).toEqual(["trips_10", "first_trip"]);
  });
});

describe("formatBadgeProgress", () => {
  it("formats per metric in French, flooring the current value", () => {
    setNumberLocale("fr");
    expect(formatBadgeProgress(badgeProgress("km_500", stats)!, "j")).toBe("312 / 500 km");
    expect(formatBadgeProgress(badgeProgress("trips_10", stats)!, "j")).toBe("8 / 10");
    expect(formatBadgeProgress(badgeProgress("streak_7", stats)!, "j")).toBe("4 / 7 j");
    expect(formatBadgeProgress(badgeProgress("money_100", stats)!, "j")).toMatch(
      /^38\s€ \/ 100\s€$/,
    );
    expect(formatBadgeProgress(badgeProgress("km_1000", stats)!, "j")).toMatch(
      /^312 \/ 1\s000 km$/,
    );
  });
});

describe("badge locales (critique F20)", () => {
  it("names and explains every badge in both locales", () => {
    for (const id of Object.keys(BADGES)) {
      expect(frBadges[`badges.name.${id}` as keyof typeof frBadges]).toBeTruthy();
      expect(frBadges[`badges.explain.${id}` as keyof typeof frBadges]).toBeTruthy();
      expect(enBadges[`badges.name.${id}` as keyof typeof enBadges]).toBeTruthy();
    }
  });

  it("keeps the French name equal to the label the server pushes", () => {
    for (const [id, badge] of Object.entries(BADGES)) {
      expect(frBadges[`badges.name.${id}` as keyof typeof frBadges]).toBe(badge.label);
    }
  });

  it("never says « streak » or « consécutifs » in French (critique F18)", () => {
    for (const value of Object.values(frBadges)) {
      expect(value).not.toMatch(/streak|consécuti/i);
    }
    for (const badge of Object.values(BADGES)) {
      expect(badge.label).not.toMatch(/streak/i);
    }
  });
});
