import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { TripPage } from "../TripPage";
import { I18nProvider } from "@/i18n/provider";

const renderTripPage = () =>
  render(
    <I18nProvider>
      <TripPage />
    </I18nProvider>,
  );

const mutateMock = vi.fn();
const pauseMock = vi.fn();
const stopMock = vi.fn();
const startMock = vi.fn();
const resetMock = vi.fn();
const restoreMock = vi.fn();
const resumeMock = vi.fn();

vi.mock("react-map-gl/maplibre", () => ({
  __esModule: true,
  default: () => null,
  Marker: () => null,
  Source: () => null,
  Layer: () => null,
}));

vi.mock("@/hooks/queries", () => ({
  useCreateTrip: () => ({
    mutate: mutateMock,
    isPending: false,
  }),
  useDeleteTripPreset: () => ({ mutate: vi.fn(), isPending: false }),
  useProfile: () => ({
    data: {
      user: {
        consumptionL100: 7,
        super73Enabled: false,
      },
    },
  }),
  useTripPresets: () => ({ data: [] }),
}));

vi.mock("@/hooks/useGpsTracking", () => ({
  limitGpsPoints: (points: unknown[]) => points,
  useAppGpsTracking: () => ({
    state: {
      isTracking: true,
      isPaused: false,
      distanceKm: 1.23,
      durationSec: 120,
      gpsPoints: [{ lat: 48.8566, lng: 2.3522, ts: Date.now() }],
      error: null,
      lastAccuracy: 5,
      speedKmh: 12,
      heading: 90,
    },
    start: startMock,
    stop: stopMock,
    reset: resetMock,
    restore: restoreMock,
    pause: pauseMock,
    resume: resumeMock,
  }),
  getTrackingBackup: () => null,
  clearTrackingBackup: vi.fn(),
  getTrackingSession: () => null,
}));

vi.mock("@/lib/stopped-session", () => ({
  getStoppedSession: () => null,
  setStoppedSession: vi.fn(),
  clearStoppedSession: vi.fn(),
  hasStoppedSession: () => false,
}));
vi.mock("@/lib/offline-queue", () => ({ queueTrip: vi.fn() }));
vi.mock("@/lib/webgl", () => ({ isWebGLSupported: () => false }));
vi.mock("@/components/MapNoWebGL", () => ({ MapNoWebGL: () => <div>Map fallback</div> }));
vi.mock("@/components/Super73ModeButton", () => ({ Super73ModeButton: () => null }));

describe("TripPage interrupt finish flow", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    mutateMock.mockReset();
    pauseMock.mockReset();
    stopMock.mockReset();
    startMock.mockReset();
    resetMock.mockReset();
    restoreMock.mockReset();
    resumeMock.mockReset();

    stopMock.mockReturnValue({
      distanceKm: 1.23,
      durationSec: 120,
      gpsPoints: [{ lat: 48.8566, lng: 2.3522, ts: 1 }],
      startedAt: "2026-04-08T10:00:00.000Z",
      endedAt: "2026-04-08T10:02:00.000Z",
    });
  });

  it("saves directly from the interrupt menu without asking for save confirmation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    renderTripPage();

    await waitFor(() => {
      expect(screen.getByText("Interrompre")).toBeTruthy();
    });

    fireEvent.click(screen.getByText("Interrompre"));

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Menu d'interruption du trajet" })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(stopMock).toHaveBeenCalledOnce();
    expect(mutateMock).toHaveBeenCalledOnce();
    expect(confirmSpy).not.toHaveBeenCalledWith("Enregistrer ce trajet ?");
  });

  // Closing the sheet without choosing used to leave the trip paused, with GPS
  // off, while the rider rode on (critique F14).
  it("resumes the ride when the sheet is closed without a choice", async () => {
    renderTripPage();
    await waitFor(() => expect(screen.getByText("Interrompre")).toBeTruthy());

    fireEvent.click(screen.getByText("Interrompre"));
    expect(pauseMock).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Fermer le menu d'interruption" }));
    expect(resumeMock).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("abandons from the sheet in two in-app taps, with no browser confirm", async () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    renderTripPage();
    await waitFor(() => expect(screen.getByText("Interrompre")).toBeTruthy());

    fireEvent.click(screen.getByText("Interrompre"));
    fireEvent.click(screen.getByRole("button", { name: "Abandonner" }));
    expect(resetMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Oui, abandonner/ }));

    expect(resetMock).toHaveBeenCalledOnce();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  // The save used to land on the idle screen with nothing said (critique F6).
  it("shows what the saved trip earned once the server confirms it", async () => {
    mutateMock.mockImplementation((_data, options) =>
      options.onSuccess({
        trip: { distanceKm: 1.23, co2SavedKg: 0.2, moneySavedEur: 0.15 },
        newBadges: ["first_trip"],
      }),
    );
    renderTripPage();
    await waitFor(() => expect(screen.getByText("Interrompre")).toBeTruthy());

    fireEvent.click(screen.getByText("Interrompre"));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    const card = await screen.findByTestId("trip-outcome");
    expect(card.dataset.kind).toBe("saved");
    expect(card.textContent).toContain("Trajet enregistré");
    expect(card.textContent).toContain("0.15");
    expect(screen.getByTestId("trip-outcome-badge").textContent).toContain("Premier trajet");
  });
});
