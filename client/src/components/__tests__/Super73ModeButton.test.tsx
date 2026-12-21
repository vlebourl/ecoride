import { beforeEach, describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Super73ModeButton } from "../Super73ModeButton";
import { I18nProvider } from "@/i18n/provider";

const useSuper73Mock = vi.fn();

vi.mock("@/hooks/useSuper73", () => ({
  useSuper73: () => useSuper73Mock(),
}));

const renderWithI18n = (ui: React.ReactElement) => render(<I18nProvider>{ui}</I18nProvider>);

describe("Super73ModeButton compact", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders a square button that stretches with the action row", () => {
    useSuper73Mock.mockReturnValue({
      status: "disconnected",
      bikeState: null,
      error: null,
      tripModeSelection: "eco",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode: vi.fn(),
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });

    renderWithI18n(<Super73ModeButton enabled compact />);

    const button = screen.getByRole("button", { name: "Super73 déconnecté" });
    // Class check only — jsdom has no stylesheet. The rendered size is measured
    // in e2e/super73-idle-button.spec.ts (aspect-square alone collapsed to 20px).
    expect(button.className).toContain("w-[4.75rem]");
    expect(button.className).toContain("self-stretch");
  });

  it("carries no headlight element: the trip header's HeadlightIndicator owns that", () => {
    useSuper73Mock.mockReturnValue({
      status: "connected",
      bikeState: { mode: "eco", assist: 2, light: true, region: "eu" },
      error: null,
      tripModeSelection: "eco",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode: vi.fn(),
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });

    renderWithI18n(<Super73ModeButton enabled compact />);

    // The label names the mode only — a light state here would suggest the
    // button controls the headlight, which it never did.
    expect(screen.getByRole("button", { name: "Mode EPAC" })).toBeTruthy();
    expect(screen.queryByTestId("super73-light-state-icon")).toBeNull();
  });

  it("falls back to the mode label when bikeState is unavailable", () => {
    useSuper73Mock.mockReturnValue({
      status: "connected",
      bikeState: null,
      error: null,
      tripModeSelection: "eco",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode: vi.fn(),
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });

    renderWithI18n(<Super73ModeButton enabled compact />);

    expect(screen.getByRole("button", { name: "Mode EPAC" })).toBeTruthy();
    expect(screen.queryByTestId("super73-light-state-icon")).toBeNull();
  });

  it("renders the Off-Road icon state", () => {
    useSuper73Mock.mockReturnValue({
      status: "connected",
      bikeState: { mode: "race", assist: 4, light: false, region: "us" },
      error: null,
      tripModeSelection: "race",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode: vi.fn(),
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });

    renderWithI18n(<Super73ModeButton enabled compact />);

    expect(screen.getByRole("button", { name: "Mode Off-Road" })).toBeTruthy();
  });

  it("renders the Auto icon state", () => {
    useSuper73Mock.mockReturnValue({
      status: "connected",
      bikeState: { mode: "eco", assist: 2, light: false, region: "eu" },
      error: null,
      tripModeSelection: "auto",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode: vi.fn(),
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });

    renderWithI18n(<Super73ModeButton enabled compact />);

    expect(screen.getByRole("button", { name: "Mode Auto" })).toBeTruthy();
  });
});

describe("Super73ModeButton mode change feedback", () => {
  const connected = (selection: "eco" | "race" | "auto") => ({
    status: "connected",
    bikeState: {
      mode: selection === "race" ? "race" : "eco",
      assist: 4,
      light: false,
      region: "eu",
    },
    error: null,
    tripModeSelection: selection,
    connect: vi.fn(),
    disconnect: vi.fn(),
    setMode: vi.fn(),
    setAssist: vi.fn(),
    setLight: vi.fn(),
    toggleMode: vi.fn(),
    cycleTripModeSelection: vi.fn(async () => {}),
    selectTripModeSelection: vi.fn(async () => {}),
  });

  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("confirms a change with a haptic pulse, doubled for Off-Road, and no banner", () => {
    const state = connected("eco");
    useSuper73Mock.mockReturnValue(state);
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });

    renderWithI18n(<Super73ModeButton enabled compact />);
    fireEvent.click(screen.getByRole("button", { name: "Mode EPAC" }));

    expect(state.cycleTripModeSelection).toHaveBeenCalledOnce();
    expect(vibrate).toHaveBeenCalledWith([60, 40, 60]);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("uses a single pulse for a road-legal mode", () => {
    useSuper73Mock.mockReturnValue(connected("race"));
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });

    renderWithI18n(<Super73ModeButton enabled compact />);
    fireEvent.click(screen.getByRole("button", { name: "Mode Off-Road" }));

    expect(vibrate).toHaveBeenCalledWith(40);
  });
});

describe("Super73ModeButton full (Mon vélo)", () => {
  const setMode = vi.fn();

  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
    setMode.mockReset();
    useSuper73Mock.mockReturnValue({
      status: "connected",
      bikeState: { mode: "eco", assist: 4, light: false, region: "eu" },
      error: null,
      tripModeSelection: "eco",
      connect: vi.fn(),
      disconnect: vi.fn(),
      setMode,
      setAssist: vi.fn(),
      setLight: vi.fn(),
      toggleMode: vi.fn(),
      cycleTripModeSelection: vi.fn(),
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("marks the active mode with the shared mode fill (critique F9)", () => {
    renderWithI18n(<Super73ModeButton enabled />);
    const epac = screen.getByRole("button", { name: "EPAC", pressed: true });
    expect(epac.className).toContain("bg-primary");
  });

  it("applies road modes in one tap", () => {
    renderWithI18n(<Super73ModeButton enabled />);
    fireEvent.click(screen.getByRole("button", { name: "Sport" }));
    expect(setMode).toHaveBeenCalledWith("sport");
  });

  it("asks before switching to Off-Road, with the road-legal warning (critique F8)", () => {
    renderWithI18n(<Super73ModeButton enabled />);
    fireEvent.click(screen.getByRole("button", { name: "Off-Road" }));

    expect(setMode).not.toHaveBeenCalled();
    const warning = screen.getByRole("alertdialog", { name: "Non homologué sur route publique" });
    expect(warning).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Annuler" }));

    fireEvent.click(screen.getByRole("button", { name: "Passer en Off-Road" }));
    expect(setMode).toHaveBeenCalledWith("race");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("cancelling the Off-Road warning leaves the mode alone", () => {
    renderWithI18n(<Super73ModeButton enabled />);
    fireEvent.click(screen.getByRole("button", { name: "Off-Road" }));
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(setMode).not.toHaveBeenCalled();
  });
});
