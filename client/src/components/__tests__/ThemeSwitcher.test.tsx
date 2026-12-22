import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeSwitcher } from "../ThemeSwitcher";
import { I18nProvider } from "@/i18n/provider";

describe("ThemeSwitcher", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.restoreAllMocks();
  });

  it("offers green and violet, and applies the one picked", () => {
    render(
      <I18nProvider>
        <ThemeSwitcher />
      </I18nProvider>,
    );
    const group = screen.getByRole("radiogroup", { name: "Thème" });
    expect(group).toBeTruthy();
    const green = screen.getByRole("radio", { name: "Vert" });
    const violet = screen.getByRole("radio", { name: "Violet" });
    expect(green.getAttribute("aria-checked")).toBe("true");

    fireEvent.click(violet);
    expect(violet.getAttribute("aria-checked")).toBe("true");
    expect(green.getAttribute("aria-checked")).toBe("false");
    expect(document.documentElement.dataset.theme).toBe("violet");
    expect(localStorage.getItem("ecoride-theme")).toBe("violet");
  });
});
