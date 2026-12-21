import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { TripHistoryPage } from "../TripHistoryPage";
import { I18nProvider } from "@/i18n/provider";

const createLocalStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;
};

vi.mock("react-map-gl/maplibre", () => ({
  __esModule: true,
  default: () => null,
  Source: () => null,
  Layer: () => null,
  useMap: () => ({ current: null }),
}));

const makeTrip = (id: string, startedAt: string) => ({
  id,
  userId: "user-1",
  distanceKm: 8.4,
  durationSec: 1500,
  co2SavedKg: 1.2,
  moneySavedEur: 2.1,
  fuelSavedL: 0.5,
  fuelPriceEur: 1.8,
  startedAt,
  endedAt: startedAt,
  gpsPoints: null,
});

vi.mock("@/hooks/queries", () => ({
  useDashboardSummary: () => ({
    data: {
      totalDistanceKm: 12,
      totalCo2SavedKg: 3,
      totalMoneySavedEur: 4,
      totalFuelSavedL: 1,
      tripCount: 1,
      currentStreak: 1,
      longestStreak: 1,
    },
    isPending: false,
  }),
  useAllTrips: () => ({
    data: {
      trips: [
        makeTrip("trip-1", "2026-12-20T07:00:00.000Z"),
        makeTrip("trip-2", "2026-12-02T16:30:00.000Z"),
        makeTrip("trip-3", "2026-11-12T07:00:00.000Z"),
      ],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    },
    isPending: false,
  }),
  useTrip: () => ({ data: null }),
  useChartTrips: () => ({ data: [], isPending: false }),
  useAchievements: () => ({ data: [], isPending: false }),
  useProfile: () => ({ data: { user: { timezone: "Europe/Paris" } } }),
  useDeleteTrip: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateTripPresetFromTrip: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("@/lib/webgl", () => ({ isWebGLSupported: () => false }));
vi.mock("@/components/MapNoWebGL", () => ({ MapNoWebGL: () => <div>Map fallback</div> }));

describe("TripHistoryPage (F16)", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageMock());
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });

  it("lists every trip grouped by month and opens the trip detail", async () => {
    render(
      <MemoryRouter initialEntries={["/stats/history"]}>
        <I18nProvider>
          <TripHistoryPage />
        </I18nProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Historique" })).toBeTruthy();
    expect(screen.getByText("3 trajets")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "décembre 2026" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "novembre 2026" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Retour aux statistiques" }).getAttribute("href")).toBe(
      "/stats",
    );

    fireEvent.click(screen.getAllByRole("button", { name: /Trajet/ })[2]!);
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Détail du trajet" })).toBeTruthy();
    });
  });
});
