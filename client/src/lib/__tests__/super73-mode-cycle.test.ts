import { describe, expect, it } from "vitest";
import { nextCycleSelection } from "../super73-mode-cycle";

describe("nextCycleSelection", () => {
  it("cycles EPAC → Off-Road → Auto → EPAC", () => {
    expect(nextCycleSelection("eco", 4)).toBe("race");
    expect(nextCycleSelection("race", 4)).toBe("auto");
    expect(nextCycleSelection("auto", 4)).toBe("eco");
  });

  it("skips Auto while assist 3 enforces EPAC", () => {
    expect(nextCycleSelection("race", 3)).toBe("eco");
  });
});
