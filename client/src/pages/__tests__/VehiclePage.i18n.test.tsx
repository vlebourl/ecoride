import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VehiclePage } from "../VehiclePage";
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

const mutateMock = vi.hoisted(() => vi.fn());

vi.mock("react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/queries", () => ({
  useProfile: () => ({
    data: {
      user: {
        id: "user-1",
        name: "Lyra",
        email: "lyra@example.com",
        image: null,
        vehicleModel: null,
        fuelType: "sp95",
        consumptionL100: 7,
        mileage: null,
        timezone: null,
        leaderboardOptOut: false,
        reminderEnabled: false,
        reminderTime: null,
        reminderDays: null,
        isAdmin: false,
        super73Enabled: true,
        super73AutoModeEnabled: true,
        super73DefaultMode: "race",
        super73DefaultAssist: 3,
        super73DefaultLight: true,
        super73AutoModeLowSpeedKmh: 13,
        super73AutoModeHighSpeedKmh: 29,
        createdAt: "2026-04-08T10:00:00.000Z",
      },
    },
    isLoading: false,
  }),
  useUpdateProfile: () => ({ mutate: mutateMock, isPending: false }),
}));

vi.mock("@/hooks/useSuper73", () => ({
  useSuper73: () => ({ status: "disconnected", bikeState: null }),
}));

vi.mock("@/lib/super73-ble", () => ({ isBleSupported: () => true }));
vi.mock("@/components/Super73ModeButton", () => ({ Super73ModeButton: () => null }));

beforeEach(() => {
  vi.stubGlobal("localStorage", createLocalStorageMock());
});

describe("VehiclePage i18n", () => {
  it("renders French copy by default", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    render(
      <I18nProvider>
        <VehiclePage />
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { name: "Mode automatique" })).toBeTruthy();
    expect(screen.getByText("Mode au démarrage")).toBeTruthy();
  });

  it("renders English copy when the persisted locale is 'en'", () => {
    localStorage.setItem("ecoride-locale", "en");
    render(
      <I18nProvider>
        <VehiclePage />
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { name: "Automatic mode" })).toBeTruthy();
    expect(screen.getByText("Mode on connect")).toBeTruthy();
  });

  it("hydrates the super73 defaults form from the current profile", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    render(
      <I18nProvider>
        <VehiclePage />
      </I18nProvider>,
    );

    // One pressed button per mode instead of a select; Off-Road is the stored default.
    expect(screen.getByRole("button", { name: "Off-Road", pressed: true })).toBeTruthy();
    // The default-assist selector is gone (#349): connecting always drives the
    // assist to 4, so a stored default decided nothing.
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
    expect(screen.getByDisplayValue("13")).toBeTruthy();
    expect(screen.getByDisplayValue("29")).toBeTruthy();
  });

  it("saves each change straight away, with no save button (critique F22)", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    mutateMock.mockReset();
    render(
      <I18nProvider>
        <VehiclePage />
      </I18nProvider>,
    );

    expect(screen.queryByRole("button", { name: /enregistrer/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "EPAC" }));
    expect(mutateMock).toHaveBeenLastCalledWith({ super73DefaultMode: "eco" }, expect.anything());

    fireEvent.click(screen.getByRole("switch", { name: "Désactiver le mode auto" }));
    expect(mutateMock).toHaveBeenLastCalledWith(
      { super73AutoModeEnabled: false },
      expect.anything(),
    );
  });

  it("saves the speed thresholds on blur only when they are valid", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    mutateMock.mockReset();
    render(
      <I18nProvider>
        <VehiclePage />
      </I18nProvider>,
    );

    const low = screen.getByDisplayValue("13");
    fireEvent.change(low, { target: { value: "40" } });
    fireEvent.blur(low);
    expect(mutateMock).not.toHaveBeenCalled();
    expect(screen.getByText(/doit être plus basse/)).toBeTruthy();

    fireEvent.change(low, { target: { value: "12" } });
    fireEvent.blur(low);
    expect(mutateMock).toHaveBeenCalledWith(
      { super73AutoModeLowSpeedKmh: 12, super73AutoModeHighSpeedKmh: 29 },
      expect.anything(),
    );
  });
});
