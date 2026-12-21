import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { TripPage } from "../TripPage";
import { I18nProvider } from "@/i18n/provider";

const mocks = vi.hoisted(() => ({
  mutateMock: vi.fn(),
  startMock: vi.fn(),
  stopMock: vi.fn(),
  resetMock: vi.fn(),
  restoreMock: vi.fn(),
  pauseMock: vi.fn(),
  resumeMock: vi.fn(),
  useSuper73Mock: vi.fn(),
}));

function renderTripPage() {
  return render(
    <I18nProvider>
      <TripPage />
    </I18nProvider>,
  );
}

vi.mock("react-map-gl/maplibre", () => ({
  __esModule: true,
  default: () => null,
  Marker: () => null,
  Source: () => null,
  Layer: () => null,
}));

vi.mock("@/hooks/queries", () => ({
  useCreateTrip: () => ({
    mutate: mocks.mutateMock,
    isPending: false,
  }),
  useDeleteTripPreset: () => ({ mutate: vi.fn(), isPending: false }),
  useProfile: () => ({
    data: {
      user: {
        consumptionL100: 7,
        super73Enabled: true,
      },
    },
  }),
  useTripPresets: () => ({ data: [] }),
}));

vi.mock("@/hooks/useGpsTracking", () => ({
  useAppGpsTracking: () => ({
    state: {
      isTracking: true,
      isPaused: false,
      distanceKm: 1.23,
      durationSec: 120,
      gpsPoints: [{ lat: 48.8566, lng: 2.3522, ts: 1 }],
      error: null,
      lastAccuracy: 5,
      speedKmh: 12,
      heading: 90,
    },
    start: mocks.startMock,
    stop: mocks.stopMock,
    reset: mocks.resetMock,
    restore: mocks.restoreMock,
    pause: mocks.pauseMock,
    resume: mocks.resumeMock,
  }),
  getTrackingBackup: () => null,
  clearTrackingBackup: vi.fn(),
  getTrackingSession: () => null,
}));

vi.mock("@/hooks/useSuper73", () => ({
  useSuper73: () => mocks.useSuper73Mock(),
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

function connectedSuper73State() {
  return {
    status: "connected",
    bikeState: { mode: "race", assist: 3, light: true, region: "eu" },
    bikeSpeedKmh: 32.4,
    batteryPercent: 75,
    rangeKm: 45,
    error: null,
    tripModeSelection: "race",
    connect: vi.fn(),
    disconnect: vi.fn(),
    setMode: vi.fn(),
    setAssist: vi.fn(),
    setLight: vi.fn(),
    toggleMode: vi.fn(),
    cycleTripModeSelection: vi.fn(),
    epacPollFallbackWarning: false,
    dismissEpacPollFallback: vi.fn(),
  };
}

describe("TripPage Super73 tracking UI", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    vi.clearAllMocks();
    mocks.useSuper73Mock.mockReturnValue(connectedSuper73State());
  });

  it("shows battery, range, assist, and classe gauges while tracking with a connected Super73", () => {
    renderTripPage();

    // While riding, battery and range move from the header chip to the big tile.
    expect(screen.queryByTestId("battery-indicator")).toBeNull();
    const tile = screen.getByTestId("battery-tile");
    // The bike reports a range; the % is derived from it, so the range leads and
    // the % follows as an estimate (critique F7).
    expect(tile.textContent).toMatch(/^45\s*km\s*75\s*%\s*estimé$/);
    expect(screen.getByLabelText("Assistance 3/4")).toBeTruthy();
    // The class is named after its mode, not a second bare "4" (critique F5).
    expect(screen.getByLabelText("Mode Off-Road, classe 4 sur 4")).toBeTruthy();
  });

  it("names the bike mode, says the speed comes from the bike, and drops live CO₂", () => {
    renderTripPage();

    expect(screen.getByText("Off-Road")).toBeTruthy();
    expect(screen.getByTestId("speed-source").dataset.source).toBe("bike");
    expect(screen.queryByText("kg CO₂")).toBeNull();
  });

  it("keeps the last battery reading and warns when the bike drops mid-ride", () => {
    const view = renderTripPage();
    expect(screen.queryByTestId("bike-lost-banner")).toBeNull();

    // useSuper73 clears battery, range and speed the moment the link drops.
    mocks.useSuper73Mock.mockReturnValue({
      ...connectedSuper73State(),
      status: "connecting",
      bikeState: null,
      bikeSpeedKmh: null,
      batteryPercent: null,
      rangeKm: null,
    });
    view.rerender(
      <I18nProvider>
        <TripPage />
      </I18nProvider>,
    );

    expect(screen.getByTestId("bike-lost-banner").textContent).toContain(
      "Vélo déconnecté · reconnexion…",
    );
    const tile = screen.getByTestId("battery-tile");
    expect(tile.dataset.stale).toBe("true");
    expect(tile.textContent).toMatch(/45\s*km/);
    expect(tile.textContent).toContain("dernière valeur");
    expect(screen.getByTestId("speed-source").dataset.source).toBe("gps");
  });
});
