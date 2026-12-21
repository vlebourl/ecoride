import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { CalculationInfo } from "../CalculationInfo";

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

const renderInfo = (consumptionL100?: number | null) =>
  render(
    <I18nProvider>
      <CalculationInfo consumptionL100={consumptionL100} />
    </I18nProvider>,
  );

describe("CalculationInfo (F50)", () => {
  it("opens a modal sheet explaining the formulas, and Escape closes it", () => {
    renderInfo(6.5);
    const trigger = screen.getByRole("button", { name: "Comment c'est calculé ?" });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Comment c'est calculé" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.textContent).toContain("2,31 kg de CO₂ par litre");
    expect(dialog.textContent).toContain("data.economie.gouv.fr");
    expect(dialog.textContent).toContain("Votre voiture : 6,5 L/100 km.");
    expect(dialog.textContent).toContain("à l'enregistrement du trajet");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("states the default consumption when no car is set", () => {
    renderInfo(null);
    fireEvent.click(screen.getByRole("button", { name: "Comment c'est calculé ?" }));
    expect(screen.getByRole("dialog").textContent).toContain("le calcul prend 7 L/100 km");
    fireEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
