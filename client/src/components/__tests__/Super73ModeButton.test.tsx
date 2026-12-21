import { beforeEach, describe, it, expect, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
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

describe("Super73ModeButton mode-change banner", () => {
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

  it("announces Off-Road in the warning style with a road-legality reminder and a haptic pulse", () => {
    const state = connected("eco");
    useSuper73Mock.mockReturnValue(state);
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });

    renderWithI18n(<Super73ModeButton enabled compact />);
    fireEvent.click(screen.getByRole("button", { name: "Mode EPAC" }));

    const toast = screen.getByTestId("mode-change-toast");
    expect(toast.dataset.mode).toBe("race");
    expect(toast.textContent).toContain("Off-Road");
    expect(toast.textContent).toContain("Non autorisé sur route ouverte");
    expect(state.cycleTripModeSelection).toHaveBeenCalledOnce();
    expect(vibrate).toHaveBeenCalledWith([60, 40, 60]);
  });

  it("undo puts back the previous selection directly, not by cycling again", () => {
    const state = connected("eco");
    useSuper73Mock.mockReturnValue(state);

    renderWithI18n(<Super73ModeButton enabled compact />);
    fireEvent.click(screen.getByRole("button", { name: "Mode EPAC" }));
    fireEvent.click(screen.getByRole("button", { name: "Revenir au mode EPAC" }));

    expect(state.selectTripModeSelection).toHaveBeenCalledWith("eco");
    expect(state.cycleTripModeSelection).toHaveBeenCalledOnce();
    expect(screen.queryByTestId("mode-change-toast")).toBeNull();
  });

  it("dismisses itself after 3 s", () => {
    useSuper73Mock.mockReturnValue(connected("race"));

    renderWithI18n(<Super73ModeButton enabled compact />);
    fireEvent.click(screen.getByRole("button", { name: "Mode Off-Road" }));
    expect(screen.getByTestId("mode-change-toast").dataset.mode).toBe("auto");

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByTestId("mode-change-toast")).toBeNull();
  });
});
