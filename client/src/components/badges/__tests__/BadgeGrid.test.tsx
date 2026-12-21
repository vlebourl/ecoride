import { describe, it, expect, beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BadgeGrid } from "../BadgeGrid";
import { enBadges } from "@/i18n/locales/badges.en";
import { I18nProvider } from "@/i18n/provider";

// Install a Storage-like mock so tests do not rely on the host localStorage
// implementation — bun on macOS ships a broken one when running under vitest
// (see src/i18n/__tests__/provider.test.tsx).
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

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageMock());
  // I18nProvider defaults to the browser locale; jsdom reports "en-US" by
  // default, so force French to match the labels asserted below.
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

function renderGrid(
  achievements: { badgeId: string; unlockedAt?: string }[] = [],
  withStats?: typeof stats,
) {
  return render(
    <I18nProvider>
      <BadgeGrid achievements={achievements as never} stats={withStats} />
    </I18nProvider>,
  );
}

describe("BadgeGrid", () => {
  it("affiche les 6 catégories", () => {
    renderGrid();
    for (const label of ["Volume", "Impact", "Régularité", "Records", "Habitudes", "Performance"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it("affiche le compteur de débloqués par catégorie", () => {
    renderGrid([{ badgeId: "first_trip" }, { badgeId: "trips_10" }]);
    expect(screen.getByText("2/12")).toBeTruthy();
  });

  it("affiche les 46 badges", () => {
    renderGrid();
    expect(screen.getAllByRole("listitem")).toHaveLength(46);
  });

  it("explique le critère d'un badge verrouillé au clic et se ferme avec Échap", () => {
    renderGrid();
    fireEvent.click(screen.getByRole("button", { name: "Lève-tôt" }));
    expect(screen.getByRole("dialog", { name: "Lève-tôt" })).toBeTruthy();
    expect(screen.getByText("Démarrer 10 trajets avant 7 h, heure locale.")).toBeTruthy();
    expect(screen.getByText("À débloquer")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("explique aussi un badge déjà débloqué", () => {
    renderGrid([{ badgeId: "first_trip" }]);
    fireEvent.click(screen.getByRole("button", { name: "Premier trajet" }));
    expect(screen.getByText("Effectuer votre premier trajet à vélo.")).toBeTruthy();
    expect(screen.getByText("Débloqué")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ne déclenche pas la navigation par balayage depuis la modale", () => {
    renderGrid();
    fireEvent.click(screen.getByRole("button", { name: "Lève-tôt" }));
    expect(screen.getByRole("dialog").closest("[data-no-swipe]")).toBeTruthy();
  });

  it("exige les sept jours pour all_week, y compris en anglais", () => {
    expect(enBadges["badges.explain.all_week"]).not.toMatch(/weekday/i);
    expect(enBadges["badges.explain.all_week"]).toMatch(/every day of the week/);
  });

  it("garde les libellés des badges verrouillés en pleine opacité, seule l'icône est atténuée (F4)", () => {
    renderGrid();
    const button = screen.getByTestId("badge-early_bird");
    expect(button.className).not.toMatch(/opacity/);
    expect(screen.getByText("Lève-tôt").className).toMatch(/\btext-text\b/);
    expect(button.querySelector("[aria-hidden='true']")!.className).toMatch(/grayscale/);
  });

  it("affiche la progression et trie les verrouillés du plus proche au plus lointain (F4)", () => {
    renderGrid([{ badgeId: "first_trip", unlockedAt: "2020-01-01T00:00:00Z" }], stats);
    expect(screen.getByText("8 / 10")).toBeTruthy();
    expect(screen.getByText("312 / 500 km")).toBeTruthy();
    const volume = screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("data-testid"))
      .filter(
        (id) =>
          id?.startsWith("badge-trips_") ||
          id?.startsWith("badge-km_") ||
          id === "badge-first_trip",
      );
    // Unlocked first, then trips_10 (80 %), km_100 is reached-but-unawarded (100 %) so it
    // ranks right after the unlocked one, then km_500 (62 %).
    expect(volume.slice(0, 4)).toEqual([
      "badge-first_trip",
      "badge-km_100",
      "badge-trips_10",
      "badge-km_500",
    ]);
  });

  it("montre la progression dans la fiche d'un badge verrouillé", () => {
    renderGrid([], stats);
    fireEvent.click(screen.getByTestId("badge-km_500"));
    expect(screen.getByText("Progression : 312 / 500 km")).toBeTruthy();
    expect(
      screen
        .getByRole("progressbar", { name: "Progression vers 500 km" })
        .getAttribute("aria-valuenow"),
    ).toBe("62");
  });

  it("marque « Nouveau » un badge débloqué dans les 7 derniers jours (F49)", () => {
    renderGrid([
      { badgeId: "first_trip", unlockedAt: new Date().toISOString() },
      { badgeId: "trips_10", unlockedAt: "2020-01-01T00:00:00Z" },
    ]);
    expect(screen.getAllByText("Nouveau")).toHaveLength(1);
    expect(screen.getByTestId("badge-first_trip").textContent).toContain("Nouveau");
  });

  it("passe à 8 colonnes en paysage (F29)", () => {
    renderGrid();
    for (const list of screen.getAllByRole("list")) {
      expect(list.className).toMatch(/land:grid-cols-8/);
    }
  });

  it("lit les noms de badges dans la locale (F20)", () => {
    localStorage.setItem("ecoride-locale", "en");
    renderGrid();
    expect(screen.getByRole("button", { name: "Early bird" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "7 days in a row" })).toBeTruthy();
  });
});
