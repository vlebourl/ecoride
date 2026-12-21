import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VehiclePage } from "../VehiclePage";
import { I18nProvider } from "@/i18n/provider";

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
        super73Enabled: true,
        super73AutoModeEnabled: false,
        super73DefaultMode: "eco",
        super73AutoModeLowSpeedKmh: 10,
        super73AutoModeHighSpeedKmh: 17,
      },
    },
    isLoading: false,
  }),
  useUpdateProfile: () => ({ mutate: mutateMock, isPending: false }),
}));

vi.mock("@/hooks/useSuper73", () => ({
  useSuper73: () => ({
    status: "connected",
    bikeState: { mode: "eco", assist: 4, light: true, region: "eu" },
    setAssist: vi.fn(),
    setLight: vi.fn(),
  }),
}));

vi.mock("@/lib/super73-ble", () => ({ isBleSupported: () => true }));
vi.mock("@/components/Super73ModeButton", () => ({ Super73ModeButton: () => null }));
vi.mock("@/components/BatteryUsage", () => ({ BatteryRangeCard: () => null }));

const renderPage = () =>
  render(
    <I18nProvider>
      <VehiclePage />
    </I18nProvider>,
  );

describe("VehiclePage Off-Road and copy", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    localStorage.clear();
    mutateMock.mockReset();
  });

  it("asks before making Off-Road the mode on connect (critique F8)", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Off-Road" }));
    expect(mutateMock).not.toHaveBeenCalled();
    expect(
      screen.getByRole("alertdialog", { name: "Non homologué sur route publique" }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "EPAC", pressed: true })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Démarrer en Off-Road" }));
    expect(mutateMock).toHaveBeenLastCalledWith({ super73DefaultMode: "race" }, expect.anything());
    expect(screen.getByRole("button", { name: "Off-Road", pressed: true })).toBeTruthy();
  });

  it("road modes still apply in one tap", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Tour" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(mutateMock).toHaveBeenLastCalledWith({ super73DefaultMode: "tour" }, expect.anything());
  });

  it("calls the light control « Phare » (critique F41)", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Phare" })).toBeTruthy();
    expect(screen.queryByText("Lumières")).toBeNull();
    expect(screen.getByRole("button", { name: /Allumé/, pressed: true })).toBeTruthy();
  });
});
