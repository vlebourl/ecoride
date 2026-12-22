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
  it("shows the bike cockpit sideways, riding, with the bike connected", () => {
    const cockpit = tripLayout("tracking", true, true, true, true);
    expect(cockpit.cockpit).toBe(true);
    expect(cockpit.cockpitHideClass).toBe(" land:hidden");
    expect(cockpit.topPanelClass).toContain("land:hidden");
    expect(cockpit.trackingMapClass).toContain("land:hidden");
    expect(cockpit.cockpitClass).toContain("col-span-3");
    expect(tripLayout("tracking", true, true, true, false).cockpit).toBe(false);
    expect(tripLayout("idle", false, true, true, true).cockpit).toBe(false);
  });

  // Vincent: « un mode horizontal avec les mêmes compteurs en mode "minimal"
  // pour un vélo non connecté », the map kept in a column (« B · carte en colonne »).
  it("without the bike, keeps the map in a column beside the cockpit", () => {
    const minimal = tripLayout("tracking", true, false, false, true);
    expect(minimal.cockpit).toBe(true);
    expect(minimal.topPanelClass).toContain("land:hidden");
    expect(minimal.trackingMapClass).not.toContain("land:hidden");
    expect(minimal.trackingMapClass).toContain("land:col-start-1");
    expect(minimal.cockpitClass).toContain("col-start-2");
    expect(minimal.gridClass).toContain("100dvh");
    // Portrait keeps the dashboard and the map as they were.
    const portrait = tripLayout("tracking", true, false, false, false);
    expect(portrait.cockpit).toBe(false);
    expect(portrait.topPanelClass).toContain("land:flex");
    expect(portrait.gridClass).toContain("minmax(19rem,46%)");
  });
});
