import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { DashboardPage } from "../DashboardPage";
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

vi.mock("/pwa-192x192.png?url", () => ({ default: "/logo.png" }));

vi.mock("react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("@/hooks/queries", () => ({
  useDashboardSummary: (period: string) => ({
    data:
      period === "day"
        ? {
            totalDistanceKm: 12.4,
            totalCo2SavedKg: 2.1,
            totalMoneySavedEur: 3.4,
            totalFuelSavedL: 1.2,
            tripCount: 2,
            currentStreak: 3,
            longestStreak: 5,
          }
        : {
            totalDistanceKm: 312.4,
            totalCo2SavedKg: 20.3,
            totalMoneySavedEur: 38.5,
            totalFuelSavedL: 12.5,
            tripCount: 8,
            currentStreak: 3,
            longestStreak: 5,
          },
    isPending: false,
  }),
  useProfile: () => ({
    data: {
      user: {
        id: "user-1",
        name: "Lyra",
        consumptionL100: 7,
        super73Enabled: false,
      },
    },
  }),
  useAchievements: () => ({
    data: [
      { id: "a1", userId: "user-1", badgeId: "first_trip", unlockedAt: new Date().toISOString() },
    ],
    isPending: false,
  }),
  useActiveAnnouncement: () => ({ data: null }),
}));

vi.mock("@/hooks/usePushNotifications", () => ({
  usePushNotifications: () => ({ status: "unsupported", busy: false, toggle: vi.fn() }),
}));

vi.mock("@/lib/offline-queue", () => ({
  getPendingTrips: () => [],
  getRejectedTrips: () => [],
}));

describe("DashboardPage progression", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageMock());
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });

  it("draws each milestone bar as current ÷ target, matching its label (F1)", () => {
    render(
      <I18nProvider>
        <DashboardPage />
      </I18nProvider>,
    );
    const money = screen.getByRole("progressbar", { name: "Un plein d'essence" });
    // 38,50 € of 75 € = 51 %; the old bar drew (38.5 − 30) / 45 ≈ 19 %.
    expect(money.getAttribute("aria-valuenow")).toBe("51");
    expect(money.getAttribute("aria-valuetext")).toMatch(/^38,50\s€ \/ 75\s€$/);
    const km = screen.getByRole("progressbar", { name: "Paris → Lyon" });
    expect(km.getAttribute("aria-valuenow")).toBe("62");
  });

  it("groups streak, milestones and badges under one named « Progression » area (F45)", () => {
    render(
      <I18nProvider>
        <DashboardPage />
      </I18nProvider>,
    );
    const area = screen.getByRole("region", { name: "Progression" });
    expect(within(area).getByRole("heading", { name: "Série" })).toBeTruthy();
    expect(within(area).getByText("3 jours d'affilée")).toBeTruthy();
    expect(within(area).getByText("Record : 5 jours d'affilée")).toBeTruthy();
    expect(within(area).getByRole("heading", { name: "Prochains paliers" })).toBeTruthy();
    expect(within(area).getByRole("heading", { name: "Prochains badges" })).toBeTruthy();
    expect(within(area).getByText("Nouveau badge : Premier trajet")).toBeTruthy();
  });

  it("shows today's figures in the shared StatTile, money through fmtMoney (F26)", () => {
    render(
      <I18nProvider>
        <DashboardPage />
      </I18nProvider>,
    );
    const today = screen.getByTestId("dashboard-today");
    expect(today.textContent).toContain("12,4");
    expect(today.textContent).toMatch(/3,40\s€/);
  });
});
