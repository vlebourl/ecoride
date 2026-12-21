import { describe, expect, it } from "vitest";
import {
  CO2_MILESTONES,
  KM_MILESTONES,
  MONEY_MILESTONES,
  getNextMilestone,
  milestoneValueLabel,
} from "../milestones";
import { setNumberLocale } from "../format-number";

describe("getNextMilestone (critique F1)", () => {
  it("draws the bar as current ÷ target, the ratio its label reads", () => {
    // 38,50 € toward 75 €: the bar used to show (38.5 − 30) / 45 ≈ 19 %.
    const m = getNextMilestone(38.5, MONEY_MILESTONES);
    expect(m.target).toBe(75);
    expect(m.progress).toBeCloseTo(38.5 / 75);
    expect(getNextMilestone(312.4, KM_MILESTONES).progress).toBeCloseTo(312.4 / 500);
  });

  it("marks the last milestone reached past the end", () => {
    const m = getNextMilestone(20000, CO2_MILESTONES);
    expect(m).toMatchObject({ target: 10000, progress: 1, reached: true });
  });
});

describe("milestoneValueLabel", () => {
  it("formats money with fmtMoney and distances with French decimals", () => {
    setNumberLocale("fr");
    const money = getNextMilestone(38.5, MONEY_MILESTONES);
    expect(milestoneValueLabel(38.5, money, "money")).toMatch(/^38,50\s€ \/ 75\s€$/);
    const km = getNextMilestone(312.4, KM_MILESTONES);
    expect(milestoneValueLabel(312.4, km, "km")).toBe("312,4 / 500 km");
    const done = getNextMilestone(50000, KM_MILESTONES);
    expect(milestoneValueLabel(50000, done, "km")).toMatch(/^40\s000 km$/);
  });
});
