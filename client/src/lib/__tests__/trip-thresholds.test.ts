import { describe, expect, it } from "vitest";
import { MIN_SAVABLE_TRIP_KM, canSaveTrip, metresLeftToSave } from "../trip-thresholds";

describe("trip thresholds", () => {
  it("needs 10 m to save a trip", () => {
    expect(MIN_SAVABLE_TRIP_KM * 1000).toBe(10);
    expect(canSaveTrip(0.0099)).toBe(false);
    expect(canSaveTrip(0.01)).toBe(true);
  });

  it("counts the metres left, rounded up, without float noise", () => {
    expect(metresLeftToSave(0)).toBe(10);
    expect(metresLeftToSave(0.004)).toBe(6);
    expect(metresLeftToSave(0.0041)).toBe(6);
    expect(metresLeftToSave(0.01)).toBe(0);
    expect(metresLeftToSave(2)).toBe(0);
  });
});
