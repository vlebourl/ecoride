import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ProfilePage } from "../ProfilePage";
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

const mocks = vi.hoisted(() => ({
  deleteAccount: vi.fn(),
  importData: vi.fn(),
  createPreset: vi.fn(),
  pushStatus: { value: "unsupported" as string },
}));

vi.mock("react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/queries", () => ({
  useProfile: () => ({
    data: {
      user: {
        id: "user-1",
        name: "Lyra",
        email: "lyra@example.com",
        image: null,
        vehicleModel: "Clio",
        fuelType: "sp95",
        consumptionL100: 6,
        timezone: null,
        isAdmin: false,
        super73Enabled: false,
        super73DefaultMode: null,
        createdAt: "2026-04-08T10:00:00.000Z",
      },
      stats: {
        totalDistanceKm: 100,
        totalCo2SavedKg: 15,
        totalMoneySavedEur: 20,
        totalFuelSavedL: 8,
        tripCount: 12,
      },
    },
    isPending: false,
  }),
  useAchievements: () => ({ data: [], isPending: false }),
  useTripPresets: () => ({ data: [] }),
  useUpdateProfile: () => ({ mutate: vi.fn(), isPending: false }),
  useFuelPrice: () => ({ data: null, isPending: false }),
  useDeleteAccount: () => ({ mutate: mocks.deleteAccount, isPending: false }),
  useDeleteTripPreset: () => ({ mutate: vi.fn(), isPending: false }),
  useExportData: () => ({ mutate: vi.fn(), isPending: false }),
  useImportData: () => ({ mutate: mocks.importData, isPending: false }),
  useSubmitFeedback: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
  useTrips: () => ({
    data: {
      trips: [
        {
          id: "trip-1",
          userId: "user-1",
          distanceKm: 6.4,
          durationSec: 1320,
          co2SavedKg: 1,
          moneySavedEur: 1,
          fuelSavedL: 0.4,
          fuelPriceEur: 1.8,
          startedAt: "2026-12-20T08:15:00.000Z",
          endedAt: "2026-12-20T08:37:00.000Z",
          gpsPoints: null,
        },
      ],
    },
    isPending: false,
    isError: false,
  }),
  useCreateTripPresetFromTrip: () => ({
    mutate: mocks.createPreset,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/usePushNotifications", () => ({
  usePushNotifications: () => ({ status: mocks.pushStatus.value, busy: false, toggle: vi.fn() }),
}));

vi.mock("@/lib/auth", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/super73-ble", () => ({ isBleSupported: () => false }));
vi.mock("@/components/LanguageSwitcher", () => ({ LanguageSwitcher: () => null }));
vi.mock("@/components/MapCacheRow", () => ({ MapCacheRow: () => null }));

const renderProfile = () =>
  render(
    <I18nProvider>
      <ProfilePage />
    </I18nProvider>,
  );

function chooseImportFile(name = "export.json") {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(["{}"], name, { type: "application/json" });
  fireEvent.change(input, { target: { files: [file] } });
  return file;
}

describe("ProfilePage account actions", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createLocalStorageMock());
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    (globalThis as typeof globalThis & { __APP_VERSION__?: string }).__APP_VERSION__ = "test";
    mocks.pushStatus.value = "unsupported";
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it("keeps Déconnexion neutral and puts account deletion in a separate Zone sensible (F13)", () => {
    renderProfile();

    const logout = screen.getByRole("button", { name: "Déconnexion" });
    expect(logout.className).not.toMatch(/danger|red/);

    const zone = screen.getByRole("region", { name: "Zone sensible" });
    expect(within(zone).getByRole("button", { name: "Supprimer mon compte" })).toBeTruthy();
    expect(within(zone).queryByRole("button", { name: "Déconnexion" })).toBeNull();
  });

  it("confirms account deletion in an in-app sheet and shows a French error (F14)", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    mocks.deleteAccount.mockImplementation((_v, opts: { onError: () => void }) => opts.onError());
    renderProfile();

    fireEvent.click(screen.getByRole("button", { name: "Supprimer mon compte" }));
    const dialog = screen.getByRole("dialog", { name: "Supprimer votre compte ?" });
    // Focus starts on the safe action.
    expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "Annuler" }));
    expect(mocks.deleteAccount).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Supprimer définitivement" }));
    expect(mocks.deleteAccount).toHaveBeenCalledTimes(1);
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(
      "La suppression a échoué. Vérifiez votre connexion et réessayez.",
    );
  });

  it("Escape on the deletion sheet cancels without deleting", () => {
    renderProfile();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer mon compte" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(mocks.deleteAccount).not.toHaveBeenCalled();
  });

  it("confirms an import in a sheet and reports the result inline, never raw error text (F14)", () => {
    const alertSpy = vi.spyOn(window, "alert");
    mocks.importData.mockImplementation((_file, opts: { onError: (e: unknown) => void }) =>
      opts.onError(new Error("Format d'export non reconnu")),
    );
    renderProfile();

    const file = chooseImportFile("mes-trajets.json");
    const dialog = screen.getByRole("dialog", {
      name: "Importer les trajets de « mes-trajets.json » ?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Importer" }));

    expect(mocks.importData).toHaveBeenCalledWith(file, expect.anything());
    expect(alertSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toBe(
      "Ce fichier n'est pas un export ecoRide : aucune liste de trajets trouvée.",
    );
  });

  it("shows a successful import inline", () => {
    mocks.importData.mockImplementation(
      (_file, opts: { onSuccess: (d: { imported: number; skipped: number }) => void }) =>
        opts.onSuccess({ imported: 3, skipped: 1 }),
    );
    renderProfile();

    chooseImportFile();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Importer" }));
    expect(screen.getByRole("status").textContent).toContain("3 trajet(s) importé(s)");
  });

  it("opens the comparison-car editor right under its row (F10, F11)", () => {
    renderProfile();

    const row = screen.getByRole("button", { name: /Voiture de comparaison/ });
    expect(row.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(row);

    expect(row.getAttribute("aria-expanded")).toBe("true");
    const editor = screen.getByRole("region", { name: "Véhicule de référence" });
    expect(row.nextElementSibling).toBe(editor);
    expect(within(editor).getByDisplayValue("Clio")).toBeTruthy();
  });

  it("explains how to re-enable notifications when the browser blocked them (F52)", () => {
    mocks.pushStatus.value = "denied";
    renderProfile();

    const howTo = screen.getByRole("button", { name: "Comment réactiver" });
    expect(howTo.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(howTo);
    expect(screen.getByText(/Paramètres du site → Notifications → Autoriser/)).toBeTruthy();
  });

  it("creates a preset from a recent trip without leaving Profil (F15)", async () => {
    mocks.createPreset.mockImplementation((_v, opts: { onSuccess: () => void }) =>
      opts.onSuccess(),
    );
    renderProfile();

    expect(screen.queryByText(/onglet Stats/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Créer depuis un trajet récent" }));
    const picker = screen.getByRole("region", { name: "Choisissez un trajet récent" });
    fireEvent.click(within(picker).getByRole("button", { name: /6,4 km · 22 min/ }));

    const label = within(picker).getByLabelText("Nom du trajet pré-enregistré");
    fireEvent.change(label, { target: { value: "Maison → Bureau" } });
    fireEvent.click(within(picker).getByRole("button", { name: "Créer" }));

    expect(mocks.createPreset).toHaveBeenCalledWith(
      { tripId: "trip-1", label: "Maison → Bureau" },
      expect.anything(),
    );
    await waitFor(() => expect(screen.getByText("Trajet pré-enregistré créé.")).toBeTruthy());
    expect(screen.queryByRole("region", { name: "Choisissez un trajet récent" })).toBeNull();
  });
});
