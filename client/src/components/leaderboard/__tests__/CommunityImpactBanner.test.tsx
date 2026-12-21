import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { CommunityImpactBanner } from "../CommunityImpactBanner";
import { I18nProvider } from "@/i18n/provider";

const stats = vi.hoisted(() => ({
  data: {
    period: "all",
    totalCo2SavedKg: 12500,
    totalFuelSavedL: 5400,
    totalMoneySavedEur: 8100,
    totalDistanceKm: 45000,
    activeUsers: 42,
    tripCount: 312,
    generatedAt: "2026-12-21T00:00:00Z",
  },
}));

vi.mock("@/hooks/queries", () => ({
  useCommunityStats: () => ({ data: stats.data, isPending: false }),
}));

// Skip the count-up animation: render final values straight away.
vi.mock("@/hooks/useCountUp", () => ({ useCountUp: (v: number) => v }));

function renderBanner() {
  return render(
    <I18nProvider>
      <CommunityImpactBanner period="all" />
    </I18nProvider>,
  );
}

describe("CommunityImpactBanner (F24, F51)", () => {
  beforeEach(() => {
    localStorage.setItem("ecoride-locale", "fr");
  });

  it("names every tile and formats values the French way", () => {
    renderBanner();
    const co2 = screen.getByTestId("community-banner-co2");
    expect(within(co2).getByText("CO₂ évité")).toBeTruthy();
    expect(co2.textContent).toContain("12,5");
    expect(
      within(screen.getByTestId("community-banner-fuel")).getByText("Carburant économisé"),
    ).toBeTruthy();
    expect(
      within(screen.getByTestId("community-banner-money")).getByText("Argent économisé"),
    ).toBeTruthy();
    const distance = screen.getByTestId("community-banner-distance");
    expect(within(distance).getByText("Distance parcourue")).toBeTruthy();
    expect(distance.textContent?.replace(/\s/g, " ")).toContain("45 000");
    expect(
      within(screen.getByTestId("community-banner-users")).getByText("Cyclistes actifs"),
    ).toBeTruthy();
  });

  it("uses no text smaller than 11 px", () => {
    const { container } = renderBanner();
    expect(container.innerHTML).not.toMatch(/text-\[(9|10)px\]/);
  });

  it("comparisons read as a « Soit … » sentence, not a formula", () => {
    renderBanner();
    const text = screen.getByTestId("community-banner-comparisons").textContent ?? "";
    expect(text.startsWith("Soit 7 allers-retours Paris–New York en avion")).toBe(true);
    expect(text).toContain("ce qu'absorbent 500 arbres en un an");
    expect(text).not.toMatch(/(^|\s)=/);
  });
});
