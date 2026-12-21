import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BatteryIndicator } from "../trip/BatteryIndicator";
import { I18nProvider } from "@/i18n/provider";

const wrap = (ui: React.ReactNode) => render(<I18nProvider>{ui}</I18nProvider>);

describe("BatteryIndicator", () => {
  // The % is derived from the range, so the range leads (critique F7).
  it("leads with the range and marks the percentage as an estimate", () => {
    wrap(<BatteryIndicator percent={75} rangeKm={65} />);
    const chip = screen.getByTestId("battery-indicator");
    expect(chip.textContent).toMatch(/^65 km75\s*% estimated$/);
    expect(screen.getByRole("img", { name: "Range 65 km, battery 75% estimated" })).toBeTruthy();
  });

  it("shows the estimated percentage alone when the bike gives no range", () => {
    wrap(<BatteryIndicator percent={75} rangeKm={null} />);
    expect(screen.getByTestId("battery-indicator").textContent).toContain("75% estimated");
  });

  it("renders nothing when percent is null", () => {
    const { container } = wrap(<BatteryIndicator percent={null} rangeKm={null} />);
    expect(container.querySelector('[data-testid="battery-indicator"]')).toBeNull();
  });
});
