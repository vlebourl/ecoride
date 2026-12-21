import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { BikeStatusCard } from "../BikeStatusCard";
import { I18nProvider } from "@/i18n/provider";

const useSuper73Mock = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/useSuper73", () => ({ useSuper73: () => useSuper73Mock() }));
vi.mock("@/hooks/useBatteryUsage", () => ({ useLearnedRange: () => null }));
vi.mock("@/lib/battery-usage", () => ({ learnedRemainingKm: () => null }));

const renderCard = () =>
  render(
    <I18nProvider>
      <MemoryRouter>
        <BikeStatusCard />
      </MemoryRouter>
    </I18nProvider>,
  );

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

// The bike at a glance before a ride (critique F19, F24), one tap from its settings (F23).
describe("BikeStatusCard", () => {
  it("shows battery, range, mode, assist and light, and opens the Vehicle page", () => {
    useSuper73Mock.mockReturnValue({
      status: "connected",
      batteryPercent: 72,
      rangeKm: 41,
      bikeState: { mode: "race", assist: 4, light: true, region: "eu" },
      connect: vi.fn(),
    });
    renderCard();
    const card = screen.getByTestId("bike-status-card");
    // Range first, the derived % after it as an estimate (critique F7).
    const battery = screen.getByTestId("bike-status-battery");
    expect(battery.textContent).toMatch(/^Autonomie41\s*km72\s*%\s*estimé$/);
    expect(card.textContent).toContain("Off-Road");
    expect(card.textContent).toContain("Phare allumé");
    expect(
      screen.getByRole("link", { name: "Ouvrir les réglages du Super73" }).getAttribute("href"),
    ).toBe("/vehicle");
  });

  it("offers to connect a disconnected bike", () => {
    const connect = vi.fn();
    useSuper73Mock.mockReturnValue({
      status: "disconnected",
      batteryPercent: null,
      rangeKm: null,
      bikeState: null,
      connect,
    });
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Connecter" }));
    expect(connect).toHaveBeenCalledOnce();
  });

  it("renders nothing where Web Bluetooth is missing", () => {
    useSuper73Mock.mockReturnValue({ status: "unsupported", connect: vi.fn() });
    renderCard();
    expect(screen.queryByTestId("bike-status-card")).toBeNull();
  });
});
