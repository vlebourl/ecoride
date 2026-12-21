import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { LeaderboardEntry } from "@ecoride/shared/api-contracts";
import { LeaderboardPage } from "../LeaderboardPage";
import { I18nProvider } from "@/i18n/provider";

const state = vi.hoisted(() => ({
  entries: [] as LeaderboardEntry[],
  userId: "me",
  calls: [] as { period: string; category: string }[],
}));

vi.mock("react-router", () => ({
  Link: ({
    children,
    to,
    className,
  }: {
    children: React.ReactNode;
    to: string;
    className?: string;
  }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/hooks/queries", () => ({
  useLeaderboard: (period: string, category: string) => {
    state.calls.push({ period, category });
    return { data: { entries: state.entries, userRank: null }, isPending: false };
  },
  useCommunityStats: () => ({ data: undefined, isPending: true }),
  useCommunityTimeline: () => ({ data: undefined, isPending: true }),
}));

vi.mock("@/lib/auth", () => ({
  useSession: () => ({ data: { user: { id: state.userId } } }),
}));

function entry(i: number, userId = `u${i}`): LeaderboardEntry {
  return {
    userId,
    name: `Rider ${i}`,
    image: null,
    totalCo2SavedKg: 100 - i,
    value: 100 - i,
    rank: i,
  };
}

function renderPage() {
  return render(
    <I18nProvider>
      <LeaderboardPage />
    </I18nProvider>,
  );
}

describe("LeaderboardPage ranking", () => {
  beforeEach(() => {
    localStorage.setItem("ecoride-locale", "fr");
    state.entries = [];
    state.calls = [];
    state.userId = "me";
  });

  it("category switcher is a labelled text control with aria-pressed (F21)", () => {
    state.entries = [entry(1)];
    renderPage();
    const group = screen.getByRole("group", { name: "Classer par" });
    const labels = within(group)
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(labels).toEqual(["CO₂", "Série", "Trajets", "Vitesse", "Économies", "Distance"]);

    const co2 = within(group).getByRole("button", { name: "CO₂" });
    const serie = within(group).getByRole("button", { name: "Série" });
    expect(co2.getAttribute("aria-pressed")).toBe("true");
    expect(co2.className).toMatch(/underline/);
    fireEvent.click(serie);
    expect(serie.getAttribute("aria-pressed")).toBe("true");
    expect(co2.getAttribute("aria-pressed")).toBe("false");
    expect(state.calls.at(-1)).toEqual({ period: "all", category: "streak" });
  });

  it("marks the current user on the podium with « Vous » (F22)", () => {
    state.entries = [entry(1), entry(2, "me"), entry(3)];
    renderPage();
    const spot = screen.getByTestId("podium-2");
    expect(spot.getAttribute("aria-current")).toBe("true");
    expect(within(spot).getByText("Vous")).toBeTruthy();
    expect(within(screen.getByTestId("podium-1")).queryByText("Vous")).toBeNull();
  });

  it("pins the user's own row when they rank below the visible top (F22)", () => {
    state.entries = Array.from({ length: 15 }, (_, i) =>
      entry(i + 1, i === 13 ? "me" : `u${i + 1}`),
    );
    renderPage();
    const own = screen.getByTestId("own-rank-row");
    expect(own.textContent).toContain("14");
    expect(own.textContent).toContain("Vous");
    expect(screen.queryByText("Rider 12")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Voir tout le classement \(5 de plus\)/ }));
    expect(screen.queryByTestId("own-rank-row")).toBeNull();
    expect(screen.getByText("Rider 12")).toBeTruthy();
  });

  it("does not pin a row when the user is already visible", () => {
    state.entries = Array.from({ length: 15 }, (_, i) =>
      entry(i + 1, i === 4 ? "me" : `u${i + 1}`),
    );
    renderPage();
    expect(screen.queryByTestId("own-rank-row")).toBeNull();
  });

  it("empty state names the period and links to a ride (F23)", () => {
    renderPage();
    expect(screen.getByText("Personne n'a encore roulé")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Semaine" }));
    expect(screen.getByText("Personne n'a roulé cette semaine")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mois" }));
    expect(screen.getByText("Personne n'a roulé ce mois-ci")).toBeTruthy();
    const cta = screen.getByRole("link", { name: /Démarrer un trajet/ });
    expect(cta.getAttribute("href")).toBe("/trip");
  });

  it("reads streak counts as « jours d'affilée » (F18)", () => {
    state.entries = [
      { ...entry(1), value: 5 },
      { ...entry(2), value: 1 },
    ];
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Série" }));
    expect(screen.getByText("5 jours d'affilée")).toBeTruthy();
    expect(screen.getByText("1 jour d'affilée")).toBeTruthy();
  });
});
