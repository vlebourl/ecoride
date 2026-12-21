import { describe, expect, it } from "vitest";
import { tripLayout } from "../trip-layout";

describe("tripLayout", () => {
  // F38: no tab swipe while a ride is running or paused.
  it("locks swipes during a ride, including a restored one", () => {
    expect(tripLayout("tracking", true, false).lockSwipe).toBe(true);
    expect(tripLayout("idle", true, false).lockSwipe).toBe(true);
    expect(tripLayout("idle", false, false).lockSwipe).toBe(false);
  });

  // F40: one battery readout sideways before a ride.
  it("hides the header battery chip sideways when the bike card shows", () => {
    const withCard = tripLayout("idle", false, true);
    expect(withCard.bikeCardShown).toBe(true);
    expect(withCard.headerBatteryClass).toContain("land:hidden");
    expect(tripLayout("idle", false, false).headerBatteryClass).not.toContain("land:hidden");
    expect(tripLayout("manual", false, true).bikeCardShown).toBe(false);
  });

  // F44: manual entry sideways takes the whole width, without the map.
  it("gives manual entry the whole width sideways", () => {
    const manual = tripLayout("manual", false, true);
    expect(manual.idleMapClass).toContain("land:hidden");
    expect(manual.bottomPanelClass).toContain("land:col-span-3");
    const idle = tripLayout("idle", false, true);
    expect(idle.idleMapClass).not.toContain("land:hidden");
    expect(idle.bottomPanelClass).toContain("land:col-start-3");
  });

  // Riding sideways with the bike connected: the cockpit replaces the map.
  it("shows the cockpit only sideways, riding, with the bike connected", () => {
    const cockpit = tripLayout("tracking", true, true, true, true);
    expect(cockpit.cockpit).toBe(true);
    expect(cockpit.cockpitHideClass).toBe(" land:hidden");
    expect(cockpit.topPanelClass).toContain("land:hidden");
    expect(tripLayout("tracking", true, true, true, false).cockpit).toBe(false);
    expect(tripLayout("tracking", true, true, false, true).cockpit).toBe(false);
    expect(tripLayout("idle", false, true, true, true).cockpit).toBe(false);
    expect(tripLayout("tracking", true, true, false, true).topPanelClass).toContain("land:flex");
  });
});
