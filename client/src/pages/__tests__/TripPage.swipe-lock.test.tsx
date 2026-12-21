import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { TripPage } from "../TripPage";
import { I18nProvider } from "@/i18n/provider";

const renderTripPage = () =>
  render(
    <I18nProvider>
      <TripPage />
    </I18nProvider>,
  );

const gpsFlags = vi.hoisted(() => ({ isTracking: true, isPaused: false }));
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
      isTracking: gpsFlags.isTracking,
      isPaused: gpsFlags.isPaused,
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

// Critique F38: a sideways swipe used to change tab in the middle of a ride.
// AppShell's useSwipeNavigation ignores touches under [data-no-swipe], so the
// trip page carries it for as long as a ride is running or paused.
describe("TripPage swipe lock during a ride", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });

  it("blocks tab swipes while the ride is running", async () => {
    Object.assign(gpsFlags, { isTracking: true, isPaused: false });
    renderTripPage();
    await waitFor(() => expect(screen.getByText("Interrompre")).toBeTruthy());
    expect(screen.getByTestId("trip-page-root").hasAttribute("data-no-swipe")).toBe(true);
  });

  it("keeps blocking them while the ride is paused", async () => {
    Object.assign(gpsFlags, { isTracking: true, isPaused: true });
    renderTripPage();
    await waitFor(() => expect(screen.getByTestId("tracking-hero")).toBeTruthy());
    expect(screen.getByTestId("trip-page-root").hasAttribute("data-no-swipe")).toBe(true);
  });

  it("lets the rider swipe between tabs when no ride is running", () => {
    Object.assign(gpsFlags, { isTracking: false, isPaused: false });
    renderTripPage();
    expect(screen.getByRole("button", { name: /Démarrer/i })).toBeTruthy();
    expect(screen.getByTestId("trip-page-root").hasAttribute("data-no-swipe")).toBe(false);
  });
});
