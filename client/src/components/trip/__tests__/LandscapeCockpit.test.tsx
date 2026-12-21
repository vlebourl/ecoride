import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LandscapeCockpit, type LandscapeCockpitProps } from "../LandscapeCockpit";
import { I18nProvider } from "@/i18n/provider";

vi.mock("../HeadlightIndicator", () => ({
  HeadlightIndicator: ({ variant }: { variant?: string }) => (
    <div data-testid="headlight-stub" data-variant={variant} />
  ),
}));
vi.mock("@/components/Super73ModeButton", () => ({
  Super73ModeButton: ({ large }: { large?: boolean }) => (
    <div data-testid="mode-button-stub" data-large={String(!!large)} />
  ),
}));

const base: LandscapeCockpitProps = {
  isPaused: false,
  speedKmh: 24.6,
  speedSource: "bike",
  distance: 8.6,
  elapsed: 1394,
  co2Saved: 1.04,
  formatTime: () => "23:14",
  assistLevel: 3,
  classeLevel: 1,
  modeLabel: "EPAC",
  modeFillClass: "bg-primary",
  limitKmh: 25,
  bike: { batteryPercent: 63, rangeKm: 38, rangeLearned: false, stale: false },
  odometerKm: 1364,
  gpsAccuracy: 4,
  onInterrupt: vi.fn(),
};

function renderCockpit(overrides: Partial<LandscapeCockpitProps> = {}) {
  return render(
    <I18nProvider>
      <LandscapeCockpit {...base} {...overrides} />
    </I18nProvider>,
  );
}

describe("LandscapeCockpit", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });
  afterEach(() => vi.clearAllMocks());

  it("shows the speed in French with the needle on it", () => {
    renderCockpit();
    const dial = screen.getByTestId("cockpit-speedometer");
    expect(dial.textContent).toContain("24,6");
    // 24.6 km/h on the 0–45 dial sweeping -135°…135°.
    expect(dial.getAttribute("data-needle-deg")).toBe("13");
    expect(screen.getByTestId("cockpit-limit-zone")).toBeTruthy();
  });

  it("puts the mode and the assistance level on the dial face", () => {
    renderCockpit();
    expect(screen.getByTestId("cockpit-mode").textContent).toBe("EPAC · Assist. 3");
    const ring = screen.getByTestId("cockpit-assist");
    expect(ring.getAttribute("data-level")).toBe("3");
    expect(ring.querySelectorAll(".stroke-primary")).toHaveLength(3);
  });

  it("shows a dash and rests the needle at zero without a speed", () => {
    renderCockpit({ speedKmh: null });
    const dial = screen.getByTestId("cockpit-speedometer");
    expect(dial.textContent).toContain("—");
    expect(dial.getAttribute("data-needle-deg")).toBe("-135");
  });

  it("draws no limit zone on a US bike", () => {
    renderCockpit({ limitKmh: null });
    expect(screen.queryByTestId("cockpit-limit-zone")).toBeNull();
  });

  it("says when the speed comes from the GPS", () => {
    renderCockpit({ speedSource: "gps" });
    expect(screen.getByTestId("cockpit-speed-unit").textContent).toBe("km/h · GPS");
  });

  it("reads the range and the estimated charge on the battery dial", () => {
    renderCockpit();
    const battery = screen.getByTestId("cockpit-battery");
    expect(battery.textContent).toContain("38 km");
    expect(battery.textContent).toContain("63\u202f% estimé");
    expect(battery.getAttribute("data-needle-deg")).toBe("31");
  });

  it("lists the odometer only when the bike sends it", () => {
    renderCockpit();
    expect(screen.getByTestId("cockpit-figure-odometer").textContent).toContain("1\u202f364");
    renderCockpit({ odometerKm: null });
    expect(screen.getAllByTestId("cockpit-figure-odometer")).toHaveLength(1);
  });

  // Vincent: the headlight is set once, the flash and the mode switch are hit
  // with winter gloves.
  it("uses the small-headlight layout and a glove-size mode switch", () => {
    renderCockpit();
    expect(screen.getByTestId("headlight-stub").getAttribute("data-variant")).toBe("cockpit");
    expect(screen.getByTestId("mode-button-stub").getAttribute("data-large")).toBe("true");
  });

  it("opens the interrupt flow from its pause button", () => {
    const onInterrupt = vi.fn();
    renderCockpit({ onInterrupt });
    fireEvent.click(screen.getByRole("button", { name: "Interrompre le trajet" }));
    expect(onInterrupt).toHaveBeenCalledOnce();
  });
});
