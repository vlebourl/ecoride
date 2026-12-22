import { afterEach, describe, expect, it } from "vitest";
import { applyTheme, getTheme, setTheme } from "../theme";

describe("colour theme", () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.head.innerHTML = "";
  });

  it("is green by default, and for an unknown stored value", () => {
    expect(getTheme()).toBe("green");
    localStorage.setItem("ecoride-theme", "pink");
    expect(getTheme()).toBe("green");
  });

  // Vincent: « un thème violet, activable dans les settings ».
  it("switches to violet and back, remembered on this device", () => {
    document.head.innerHTML = '<meta name="theme-color" content="#1e272e">';
    setTheme("violet");
    expect(getTheme()).toBe("violet");
    expect(document.documentElement.dataset.theme).toBe("violet");
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      "#1c1a26",
    );

    setTheme("green");
    expect(localStorage.getItem("ecoride-theme")).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute("content")).toBe(
      "#1e272e",
    );
  });

  it("applies without a theme-color tag", () => {
    expect(() => applyTheme("violet")).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("violet");
  });
});
