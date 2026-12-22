import { describe, expect, it } from "vitest";
import {
  arcPath,
  assistLimitKmh,
  assistSegments,
  averageSpeedKmh,
  dialTicks,
  odometerDigits,
  polar,
  SPEED_DIAL,
  valueAngle,
} from "../cockpit-gauge";

describe("cockpit gauge geometry", () => {
  it("measures angles clockwise from 12 o'clock", () => {
    expect(polar(0, 0, 10, 0)).toEqual({ x: 0, y: -10 });
    expect(polar(0, 0, 10, 90)).toEqual({ x: 10, y: 0 });
  });

  it("maps speed onto the 270° sweep and stops at the ends", () => {
    expect(valueAngle(SPEED_DIAL, 0)).toBe(-135);
    expect(valueAngle(SPEED_DIAL, 22.5)).toBe(0);
    expect(valueAngle(SPEED_DIAL, 45)).toBe(135);
    expect(valueAngle(SPEED_DIAL, 80)).toBe(135);
    expect(valueAngle(SPEED_DIAL, -3)).toBe(-135);
  });

  it("flags arcs wider than a half turn as large", () => {
    expect(arcPath(SPEED_DIAL, 100, 0, 45)).toContain(" 0 1 1 ");
    expect(arcPath(SPEED_DIAL, 100, 25, 45)).toContain(" 0 0 1 ");
  });

  it("puts a major tick every 5 km/h", () => {
    const ticks = dialTicks(SPEED_DIAL, 1, 5, 182, 156, 168);
    expect(ticks).toHaveLength(46);
    expect(ticks.filter((t) => t.major)).toHaveLength(10);
  });

  it("lights as many assistance segments as the level", () => {
    expect(assistSegments(190, 190, 100, 3).map((s) => s.lit)).toEqual([true, true, true, false]);
    expect(assistSegments(190, 190, 100, 0).some((s) => s.lit)).toBe(false);
  });

  it("draws the 25 km/h limit on EU bikes only", () => {
    expect(assistLimitKmh("eu")).toBe(25);
    expect(assistLimitKmh("us")).toBeNull();
    expect(assistLimitKmh(undefined)).toBeNull();
  });

  it("gives an average speed only after the first minute", () => {
    expect(averageSpeedKmh(0.2, 30)).toBeNull();
    expect(averageSpeedKmh(8.6, 1394)).toBeCloseTo(22.2, 1);
  });

  it("splits the odometer into drums, tenths last, leading zeros kept", () => {
    expect(odometerDigits(1364.9)).toEqual([0, 1, 3, 6, 4, 9]);
    // Float noise from the 100 m steps must not drop a tenth.
    expect(odometerDigits(0.1 + 0.2)).toEqual([0, 0, 0, 0, 0, 3]);
    expect(odometerDigits(100000.4)).toEqual([0, 0, 0, 0, 0, 4]);
    expect(odometerDigits(-2)).toEqual([0, 0, 0, 0, 0, 0]);
    // The trip counter has four drums.
    expect(odometerDigits(8.6, 4)).toEqual([0, 0, 8, 6]);
  });
});
