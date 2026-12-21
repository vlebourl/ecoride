import { beforeEach, describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { InterruptMenu } from "../InterruptMenu";
import { I18nProvider } from "@/i18n/provider";

const renderWithI18n = (ui: React.ReactElement) => render(<I18nProvider>{ui}</I18nProvider>);

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

describe("InterruptMenu", () => {
  const baseProps = {
    onResume: vi.fn(),
    onStop: vi.fn(),
    onAbandon: vi.fn(),
    onClose: vi.fn(),
  };

  it("disables Enregistrer when canStop is false and says why, in the sheet", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={false} />);
    const btn = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    // A title tooltip never shows on a phone (critique F16).
    const reason = screen.getByText("Distance trop courte pour enregistrer");
    expect(btn.getAttribute("aria-describedby")).toBe(reason.id);
  });

  // Critique F42: "trop courte" said nothing about how far was left.
  it("says how many metres are left and the minimum when the ride is too short", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={false} distanceKm={0.004} />);
    const btn = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    const reason = screen.getByText("Encore 6 m (min. 10 m) pour enregistrer");
    expect(btn.getAttribute("aria-describedby")).toBe(reason.id);
  });

  it("enables Enregistrer when canStop is true", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={true} />);
    const btn = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
  });

  it("renders Enregistrer as a positive secondary action distinct from Reprendre", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={true} />);

    const resume = screen.getByRole("button", { name: "Reprendre" });
    const save = screen.getByRole("button", { name: "Enregistrer" });

    expect(resume.className).toContain("bg-primary");
    expect(resume.className).toContain("text-bg");
    expect(save.className).toContain("border-primary/40");
    expect(save.className).toContain("bg-primary/10");
    expect(save.className).toContain("text-primary-light");
    expect(save.className).not.toContain("bg-primary ");
    expect(save.className).not.toContain("bg-surface-high");
  });

  it("puts Reprendre in the bottom slot, where the finger already is, and Abandonner at the top", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={true} />);
    const actions = screen.getByRole("button", { name: "Reprendre" }).parentElement!;
    const labels = [...actions.querySelectorAll("button")].map((b) => b.textContent?.trim());
    expect(labels).toEqual(["Abandonner", "Enregistrer", "Reprendre"]);
  });

  it("ignores taps for 400 ms after opening, so the opening tap cannot pick an action", () => {
    vi.useFakeTimers();
    try {
      renderWithI18n(<InterruptMenu {...baseProps} canStop={true} />);
      const actions = screen.getByRole("button", { name: "Reprendre" }).parentElement!;
      expect(actions.dataset.armed).toBe("false");
      expect(actions.className).toContain("pointer-events-none");
      act(() => vi.advanceTimersByTime(400));
      expect(actions.dataset.armed).toBe("true");
      expect(actions.className).not.toContain("pointer-events-none");
    } finally {
      vi.useRealTimers();
    }
  });

  it("asks twice before abandoning, inside the sheet, without a browser confirm", () => {
    const confirmSpy = vi.spyOn(window, "confirm");
    const onAbandon = vi.fn();
    renderWithI18n(<InterruptMenu {...baseProps} onAbandon={onAbandon} canStop={true} />);

    fireEvent.click(screen.getByRole("button", { name: "Abandonner" }));
    expect(onAbandon).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Oui, abandonner/ }));
    expect(onAbandon).toHaveBeenCalledOnce();
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  it("re-arms after the abandon button turns into its confirm, so one bounce cannot do both", () => {
    vi.useFakeTimers();
    try {
      renderWithI18n(<InterruptMenu {...baseProps} canStop={true} />);
      act(() => vi.advanceTimersByTime(400));
      fireEvent.click(screen.getByRole("button", { name: "Abandonner" }));
      const actions = screen.getByRole("button", { name: "Reprendre" }).parentElement!;
      expect(actions.dataset.armed).toBe("false");
      act(() => vi.advanceTimersByTime(400));
      expect(actions.dataset.armed).toBe("true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("is a modal dialog that focuses Reprendre and closes on Escape (critique F26)", () => {
    const onClose = vi.fn();
    renderWithI18n(<InterruptMenu {...baseProps} onClose={onClose} canStop={true} />);

    expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Reprendre" }));
    const close = screen.getByRole("button", { name: "Fermer le menu d'interruption" });
    expect(close.className).toContain("h-11");
    expect(close.className).toContain("w-11");

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("closes when the rider taps outside the sheet", () => {
    const onClose = vi.fn();
    renderWithI18n(<InterruptMenu {...baseProps} onClose={onClose} canStop={true} />);
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("interrupt-backdrop"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
