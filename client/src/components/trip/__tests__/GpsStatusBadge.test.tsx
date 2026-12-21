import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { GpsStatusBadge } from "../GpsStatusBadge";
import { I18nProvider } from "@/i18n/provider";

const renderBadge = (props: Partial<React.ComponentProps<typeof GpsStatusBadge>>) =>
  render(
    <I18nProvider>
      <GpsStatusBadge
        uiState="idle"
        gpsAccuracy={null}
        idleAccuracy={null}
        isTracking={false}
        gpsStatus="active"
        {...props}
      />
    </I18nProvider>,
  );

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

// Colour alone does not read in sunlight or for colour-blind riders (critique F21):
// each state gets its own look, and the waiting state says what it is doing.
describe("GpsStatusBadge", () => {
  it.each([
    [{ idleAccuracy: 5 }, "precise", "Précis · 5m"],
    [{ idleAccuracy: 20 }, "medium", "Moyen · 20m"],
    [{ idleAccuracy: 60 }, "low", "Faible · 60m"],
    [{ gpsStatus: "waiting" as const }, "searching", "Recherche GPS"],
    [{ gpsStatus: "denied" as const }, "off", "GPS refusé"],
    [{ gpsStatus: "unavailable" as const }, "off", "GPS indisponible"],
  ])("%o shows the %s look", (props, look, label) => {
    renderBadge(props);
    const badge = screen.getByTestId("gps-status");
    expect(badge.dataset.look).toBe(look);
    expect(badge.textContent).toBe(label);
  });

  it("uses the tracking accuracy during a ride", () => {
    renderBadge({ uiState: "tracking", isTracking: true, gpsAccuracy: 8, gpsStatus: "waiting" });
    expect(screen.getByTestId("gps-status").dataset.look).toBe("precise");
  });
});
