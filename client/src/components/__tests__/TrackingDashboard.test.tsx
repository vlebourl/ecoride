import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrackingDashboard } from "../trip/TrackingDashboard";
import { I18nProvider } from "@/i18n/provider";

const wrap = (ui: React.ReactNode) => render(<I18nProvider>{ui}</I18nProvider>);
const base = {
  isPaused: false,
  speedKmh: 24,
  distance: 0,
  co2Saved: 0,
  elapsed: 0,
  formatTime: () => "00:00",
};

describe("TrackingDashboard", () => {
  it("renders both gauges when assist and classe levels are provided", () => {
    const { container } = wrap(<TrackingDashboard {...base} assistLevel={2} classeLevel={1} />);
    // Only the assist gauge is a bar meter: 2 filled bars.
    expect(container.querySelectorAll('[data-filled="true"]').length).toBe(2);
    expect(screen.getByTestId("mode-gauge")).toBeTruthy();
    expect(screen.getByText("24")).toBeTruthy();
  });

  // Critique F5: two identical "4"s, the right one an unnamed drive class.
  it("names the mode large and the class small, in a different shape from assistance", () => {
    wrap(
      <TrackingDashboard
        {...base}
        assistLevel={4}
        classeLevel={4}
        modeLabel="Off-Road"
        modeFillClass="bg-warning"
      />,
    );
    const gauge = screen.getByRole("img", { name: "Mode Off-Road, class 4 of 4" });
    expect(gauge.textContent).toBe("Off-RoadClass 4");
    expect(gauge.querySelector("[data-filled]")).toBeNull();
    expect(screen.getByTestId("mode-gauge-strip").className).toContain("bg-warning");
    // The only bare numeral 4 left is the assist level.
    expect(screen.getAllByText("4")).toHaveLength(1);
  });

  // Critique F6: the range used the Off-Road triangle.
  it("shows the range without the Off-Road triangle", () => {
    const { container } = wrap(
      <TrackingDashboard
        {...base}
        bike={{ batteryPercent: 75, rangeKm: 45, rangeLearned: false, stale: false }}
      />,
    );
    expect(container.querySelector("svg.lucide-triangle")).toBeNull();
    expect(screen.getByTestId("battery-tile").textContent).toMatch(/^45 km75\s*% estimated$/);
  });

  it("renders speed only when no levels are provided (unchanged dashboard)", () => {
    const { container } = wrap(<TrackingDashboard {...base} />);
    expect(container.querySelectorAll('[data-filled="true"]').length).toBe(0);
    expect(screen.getByText("24")).toBeTruthy();
  });

  it("lays the hero out as a 3-column grid so the speed stays centered between edge gauges", () => {
    const { container } = wrap(<TrackingDashboard {...base} assistLevel={2} classeLevel={1} />);
    const hero = container.querySelector('[data-testid="tracking-hero"]');
    expect(hero).toBeTruthy();
    expect(hero!.className).toContain("grid-cols-3");
  });

  it("pins the assist gauge to the left edge and the classe gauge to the right edge", () => {
    wrap(<TrackingDashboard {...base} assistLevel={3} classeLevel={4} />);
    const left = screen.getByTestId("hero-gauge-left");
    const right = screen.getByTestId("hero-gauge-right");
    // assist gauge sits in the left slot, classe gauge in the right slot
    expect(within(left).getByLabelText(/Assist 3\/4/)).toBeTruthy();
    expect(within(right).getByLabelText(/class 4 of 4|Class 4/)).toBeTruthy();
    expect(left.className).toContain("justify-self-start");
    expect(right.className).toContain("justify-self-end");
  });

  it("keeps the speed centered when only the assist gauge is present (US mode, no classe)", () => {
    wrap(<TrackingDashboard {...base} assistLevel={2} />);
    // left slot holds the assist gauge, right slot exists but is empty
    expect(
      within(screen.getByTestId("hero-gauge-left")).getByLabelText(/Assist 2\/4/),
    ).toBeTruthy();
    expect(within(screen.getByTestId("hero-gauge-right")).queryByRole("img")).toBeNull();
    expect(screen.getByText("24")).toBeTruthy();
  });

  it("keeps the speed centered when only the classe gauge is present", () => {
    wrap(<TrackingDashboard {...base} classeLevel={1} />);
    expect(within(screen.getByTestId("hero-gauge-left")).queryByRole("img")).toBeNull();
    expect(within(screen.getByTestId("hero-gauge-right")).getByLabelText(/Class 1/)).toBeTruthy();
    expect(screen.getByText("24")).toBeTruthy();
  });

  // "PAUSÉ" over "EN PAUSE" said it twice (critique F15).
  it("keeps the last speed, dimmed, with a single pause pill", () => {
    wrap(<TrackingDashboard {...base} isPaused />);
    expect(screen.getByText("24").className).toContain("text-text-dim");
    expect(screen.getByTestId("paused-pill")).toBeTruthy();
    expect(screen.queryByText("PAUSÉ")).toBeNull();
    expect(screen.getAllByText(/pause/i)).toHaveLength(1);
  });
});
