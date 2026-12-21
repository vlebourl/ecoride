import { describe, expect, it } from "vitest";
import { fr, type TranslationKey } from "@/i18n/locales/fr";
import { setNumberLocale } from "@/lib/format-number";
import { formatScore, pickTicks, splitRanking } from "@/lib/leaderboard-format";

const t = (key: TranslationKey) => fr[key];

describe("pickTicks (F24)", () => {
  it("keeps every value when there are few", () => {
    expect(pickTicks([1, 2, 3], 5)).toEqual([1, 2, 3]);
  });

  it("thins a long axis to evenly spaced ticks, first and last kept", () => {
    const days = Array.from({ length: 30 }, (_, i) => i + 1);
    const ticks = pickTicks(days, 5);
    expect(ticks).toHaveLength(5);
    expect(ticks[0]).toBe(1);
    expect(ticks.at(-1)).toBe(30);
    expect(new Set(ticks).size).toBe(5);
  });
});

describe("splitRanking", () => {
  const entries = Array.from({ length: 12 }, (_, i) => ({ userId: `u${i + 1}` }));

  it("collapses after the visible top and reports the user's hidden row", () => {
    const s = splitRanking(entries, "u12", false, 10);
    expect(s.podium).toHaveLength(3);
    expect(s.list.map((e) => e.userId)).toEqual(["u4", "u5", "u6", "u7", "u8", "u9", "u10"]);
    expect(s.hiddenCount).toBe(2);
    expect(s.ownHidden?.userId).toBe("u12");
  });

  it("shows everything and pins nothing once expanded", () => {
    const s = splitRanking(entries, "u12", true, 10);
    expect(s.list).toHaveLength(9);
    expect(s.hiddenCount).toBe(0);
    expect(s.ownHidden).toBeNull();
  });

  it("pins nothing when the user is on the podium or absent", () => {
    expect(splitRanking(entries, "u1", false, 10).ownHidden).toBeNull();
    expect(splitRanking(entries, "nobody", false, 10).ownHidden).toBeNull();
    expect(splitRanking(entries, undefined, false, 10).ownHidden).toBeNull();
  });
});

describe("formatScore", () => {
  it("uses French decimals and singular/plural units", () => {
    setNumberLocale("fr");
    expect(formatScore("co2", 12.44, t)).toBe("12,4 kg");
    expect(formatScore("streak", 1, t)).toBe("1 jour d'affilée");
    expect(formatScore("streak", 6, t)).toBe("6 jours d'affilée");
    expect(formatScore("trips", 1, t)).toBe("1 trajet");
    expect(formatScore("speed", 23.6, t)).toBe("24 km/h");
    expect(formatScore("money", 38.5, t).replace(/\s/g, " ")).toBe("38,50 €");
  });
});
