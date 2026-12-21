import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { I18nProvider } from "@/i18n/provider";
import { NextBadgesStrip } from "../NextBadgesStrip";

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

const stats = {
  tripCount: 8,
  totalDistanceKm: 312.4,
  totalCo2SavedKg: 48.2,
  totalFuelSavedL: 20.9,
  totalMoneySavedEur: 38.5,
  longestStreak: 4,
};

function renderStrip(achievements: { badgeId: string; unlockedAt: string }[]) {
  return render(
    <MemoryRouter>
      <I18nProvider>
        <NextBadgesStrip achievements={achievements as never} stats={stats} />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe("NextBadgesStrip (F3)", () => {
  it("shows the three badges closest to unlock with their progress", () => {
    renderStrip([
      { badgeId: "first_trip", unlockedAt: "2020-01-01T00:00:00Z" },
      { badgeId: "km_100", unlockedAt: "2020-01-01T00:00:00Z" },
      { badgeId: "co2_10kg", unlockedAt: "2020-01-01T00:00:00Z" },
    ]);
    const items = within(screen.getByTestId("next-badges")).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]!.textContent).toContain("25 L économisés");
    expect(items[0]!.textContent).toContain("20 / 25 L");
    expect(items[1]!.textContent).toContain("10 trajets");
    expect(screen.getAllByRole("progressbar")).toHaveLength(3);
  });

  it("links to the full grid on Stats", () => {
    renderStrip([]);
    expect(screen.getByRole("link", { name: /Tous les badges/ }).getAttribute("href")).toBe(
      "/stats#badges",
    );
  });

  it("announces a badge unlocked this week (F49)", () => {
    renderStrip([{ badgeId: "first_trip", unlockedAt: new Date().toISOString() }]);
    expect(screen.getByText("Nouveau badge : Premier trajet")).toBeTruthy();
  });
});
