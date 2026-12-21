import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { RideInProgressPill } from "../RideInProgressPill";
import { I18nProvider } from "@/i18n/provider";

const gpsState = vi.hoisted(() => ({
  isTracking: true,
  isPaused: false,
  distanceKm: 3.24,
  durationSec: 754,
}));
vi.mock("@/hooks/useGpsTracking", () => ({
  useAppGpsTracking: () => ({ state: gpsState }),
}));

const renderAt = (path: string) =>
  render(
    <I18nProvider>
      <MemoryRouter initialEntries={[path]}>
        <RideInProgressPill />
      </MemoryRouter>
    </I18nProvider>,
  );

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  gpsState.isTracking = true;
});

// A ride keeps recording on other tabs; nothing used to say so (critique F25).
describe("RideInProgressPill", () => {
  it("shows on another page during a ride and leads back to the trip", () => {
    renderAt("/stats");
    const pill = screen.getByTestId("ride-in-progress");
    expect(pill.getAttribute("href")).toBe("/trip");
    expect(pill.textContent).toContain("Trajet en cours");
    expect(pill.textContent).toContain("3.2 km");
  });

  it("stays off the trip screen itself", () => {
    renderAt("/trip");
    expect(screen.queryByTestId("ride-in-progress")).toBeNull();
  });

  it("stays off when no ride is running", () => {
    gpsState.isTracking = false;
    renderAt("/stats");
    expect(screen.queryByTestId("ride-in-progress")).toBeNull();
  });
});
