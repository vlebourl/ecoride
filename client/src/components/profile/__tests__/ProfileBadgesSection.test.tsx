import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { I18nProvider } from "@/i18n/provider";
import { ProfileBadgesSection } from "../ProfileBadgesSection";

vi.mock("@/hooks/queries", () => ({
  useProfile: () => ({
    data: {
      user: { id: "user-1" },
      stats: {
        totalDistanceKm: 312.4,
        totalCo2SavedKg: 48.2,
        totalMoneySavedEur: 38.5,
        totalFuelSavedL: 20.9,
        tripCount: 8,
      },
    },
  }),
}));

const createLocalStorageMock = () => {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as unknown as Storage;
};

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageMock());
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

describe("ProfileBadgesSection (F3)", () => {
  it("shows a compact strip of three badges, not the 46-badge grid", () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <ProfileBadgesSection achievements={[]} />
        </I18nProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Prochains badges" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByText("Lève-tôt")).toBeNull();
    expect(screen.getByRole("link", { name: /Tous les badges/ }).getAttribute("href")).toBe(
      "/stats#badges",
    );
  });
});
