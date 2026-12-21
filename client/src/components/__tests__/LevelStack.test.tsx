import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LevelStack } from "../trip/LevelStack";

function filledCount(container: HTMLElement): number {
  return container.querySelectorAll('[data-filled="true"]').length;
}

describe("LevelStack", () => {
  it("fills cumulatively from the bottom for level 2", () => {
    const { container } = render(
      <LevelStack level={2} activeColor="bg-primary" label="Assist" ariaLabel="Assist 2/4" />,
    );
    expect(filledCount(container)).toBe(2);
  });

  it("renders no filled cell at level 0", () => {
    const { container } = render(
      <LevelStack level={0} activeColor="bg-primary" label="Assist" ariaLabel="Assist 0/4" />,
    );
    expect(filledCount(container)).toBe(0);
  });

  it("fills all four cells at level 4 (and clamps above)", () => {
    const { container } = render(
      <LevelStack level={9} activeColor="bg-primary" label="Assist" ariaLabel="Assist 4/4" />,
    );
    expect(filledCount(container)).toBe(4);
  });

  // Numbered rounded cells read as four buttons (critique F11): the level is one
  // large numeral and the bars carry no digits.
  it("reads as a meter: one numeral for the level, bars without digits", () => {
    const { container, getByText } = render(
      <LevelStack level={3} activeColor="bg-primary" label="Assist" ariaLabel="Assist 3/4" />,
    );
    expect(getByText("3")).toBeTruthy();
    const bars = [...container.querySelectorAll("[data-filled]")];
    expect(bars).toHaveLength(4);
    expect(bars.every((bar) => bar.textContent === "")).toBe(true);
  });
});
