import { beforeEach, describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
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

  it("disables Enregistrer when canStop is false", () => {
    renderWithI18n(<InterruptMenu {...baseProps} canStop={false} />);
    const btn = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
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
});
