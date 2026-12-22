import { beforeEach, describe, expect, it } from "vitest";
import { recordRideSpeed, resetRideMaxSpeed } from "../ride-max-speed";

const RIDING = { isTracking: true, isPaused: false };
const PAUSED = { isTracking: true, isPaused: true };

describe("ride top speed", () => {
  beforeEach(resetRideMaxSpeed);

  it("keeps the highest speed seen while the ride counts", () => {
    expect(recordRideSpeed("a", null, RIDING)).toBeNull();
    expect(recordRideSpeed("a", 18.2, RIDING)).toBe(18.2);
    expect(recordRideSpeed("a", 31.8, RIDING)).toBe(31.8);
    expect(recordRideSpeed("a", 12, RIDING)).toBe(31.8);
  });

  it("ignores speeds while paused and starts again on a new ride", () => {
    recordRideSpeed("a", 20, RIDING);
    expect(recordRideSpeed("a", 45, PAUSED)).toBe(20);
    expect(recordRideSpeed("b", 9, RIDING)).toBe(9);
  });

  it("has nothing without a tracking session", () => {
    expect(recordRideSpeed(null, 30, RIDING)).toBeNull();
  });
});
