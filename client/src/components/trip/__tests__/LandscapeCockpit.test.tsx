import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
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
  bikeConnected: true,
  maxSpeedKmh: null,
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

  it("puts the mode and the assistance level on the dial face without an odometer", () => {
    renderCockpit({ odometerKm: null });
    expect(screen.getByTestId("cockpit-mode").textContent).toBe("EPAC · Assist. 3");
    expect(screen.queryByTestId("cockpit-odometer")).toBeNull();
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

  // Vincent: « un odomètre "analogique" qui simule les chiffres qui tournent ».
  it("shows the bike's total distance on rolling drums in place of the mode", () => {
    renderCockpit({ odometerKm: 1364.9 });
    const odo = screen.getByTestId("cockpit-odometer");
    expect(odo.getAttribute("data-digits")).toBe("013649");
    expect(odo.getAttribute("aria-label")).toBe("Compteur kilométrique : 1\u202f364,9 km");
    expect(screen.queryByTestId("cockpit-mode")).toBeNull();
    expect(screen.queryByTestId("cockpit-figure-odometer")).toBeNull();
  });

  it("rolls a drum past 9 on to 0, then settles on the first 0 of the strip", () => {
    vi.useFakeTimers();
    try {
      const { rerender } = renderCockpit({ odometerKm: 1364.9 });
      const strip = (i: number) =>
        screen.getByTestId("cockpit-odometer").querySelectorAll<SVGGElement>("g[style]")[i].style
          .transform;
      expect(strip(5)).toBe("translateY(-270px)");
      rerender(
        <I18nProvider>
          <LandscapeCockpit {...base} odometerKm={1365} />
        </I18nProvider>,
      );
      // Tenths 9 → trailing 0 (index 10), units 4 → 5 straight down.
      expect(strip(5)).toBe("translateY(-300px)");
      expect(strip(4)).toBe("translateY(-150px)");
      act(() => vi.advanceTimersByTime(500));
      expect(strip(5)).toBe("translateY(0px)");
      expect(screen.getByTestId("cockpit-odometer").getAttribute("data-digits")).toBe("013650");
    } finally {
      vi.useRealTimers();
    }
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

  // Vincent: « un mode horizontal avec les mêmes compteurs en mode "minimal"
  // pour un vélo non connecté », version « B · carte en colonne ».
  describe("without the bike", () => {
    const noBike: Partial<LandscapeCockpitProps> = {
      bikeConnected: false,
      speedSource: "gps",
      assistLevel: null,
      classeLevel: null,
      modeLabel: null,
      modeFillClass: null,
      limitKmh: null,
      bike: null,
      odometerKm: null,
      maxSpeedKmh: 31.8,
    };

    it("rolls the ride's distance on the dial, with no bike control", () => {
      renderCockpit(noBike);
      expect(screen.getByTestId("landscape-cockpit").getAttribute("data-variant")).toBe("minimal");
      const trip = screen.getByTestId("cockpit-trip-odometer");
      expect(trip.getAttribute("data-digits")).toBe("0086");
      expect(trip.getAttribute("aria-label")).toBe("Trajet : 8,6 km");
      expect(screen.queryByTestId("cockpit-odometer")).toBeNull();
      expect(screen.queryByTestId("cockpit-mode")).toBeNull();
      expect(screen.queryByTestId("cockpit-assist")).toBeNull();
      expect(screen.queryByTestId("headlight-stub")).toBeNull();
      expect(screen.queryByTestId("mode-button-stub")).toBeNull();
      expect(screen.queryByTestId("cockpit-battery")).toBeNull();
    });

    it("marks the average and the top speed on the scale", () => {
      renderCockpit(noBike);
      expect(screen.getByTestId("cockpit-average")).toBeTruthy();
      // 31.8 km/h on the 0–45 dial sweeping -135°…135°.
      expect(screen.getByTestId("cockpit-max").getAttribute("data-deg")).toBe("56");
      const dial = screen.getByTestId("cockpit-speedometer");
      expect(dial.getAttribute("aria-label")).toBe(
        "Vitesse 24,6 km/h, moyenne 22,2 km/h, maximum 31,8 km/h",
      );
      // The GPS is the only source here: no amber warning on the unit.
      expect(screen.getByTestId("cockpit-speed-unit").getAttribute("class")).toContain(
        "fill-text-muted",
      );
    });

    it("lists duration, average, top speed and CO₂, then the interrupt button", () => {
      renderCockpit(noBike);
      const ids = [...screen.getByTestId("cockpit-figures").children].map((c) =>
        c.getAttribute("data-testid"),
      );
      expect(ids).toEqual([
        "cockpit-figure-time",
        "cockpit-figure-average",
        "cockpit-figure-max",
        "cockpit-figure-co2",
      ]);
      expect(screen.getByTestId("cockpit-figure-max").textContent).toContain("31,8");
      const onInterrupt = vi.fn();
      renderCockpit({ ...noBike, onInterrupt });
      fireEvent.click(screen.getAllByRole("button", { name: "Interrompre le trajet" })[1]!);
      expect(onInterrupt).toHaveBeenCalledOnce();
    });

    it("shows a dash for the top speed before any reading", () => {
      renderCockpit({ ...noBike, maxSpeedKmh: null });
      expect(screen.getByTestId("cockpit-figure-max").textContent).toContain("—");
      expect(screen.queryByTestId("cockpit-max")).toBeNull();
    });
  });
});
