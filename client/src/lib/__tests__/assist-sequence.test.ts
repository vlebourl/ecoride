import { describe, expect, it } from "vitest";
import { trackAssistChange, type AssistStep } from "../assist-sequence";

/** Feeds a list of assist levels, one every `gapMs`, and says when it fired. */
function run(levels: number[], gapMs = 500): number[] {
  let steps: AssistStep[] = [];
  const fired: number[] = [];
  for (let i = 1; i < levels.length; i++) {
    const r = trackAssistChange(steps, levels[i - 1]!, levels[i]!, i * gapMs);
    steps = r.steps;
    if (r.triggered) fired.push(i);
  }
  return fired;
}

describe("assist sequence → headlight flash", () => {
  // Vincent: « genre - + - + ça fait 2s d'appel de phare ».
  it("fires on − + − +, on the fourth press", () => {
    expect(run([2, 1, 2, 1, 2])).toEqual([4]);
  });

  it("fires on + − + − too, so it works from level 0", () => {
    expect(run([0, 1, 0, 1, 0])).toEqual([4]);
  });

  it("ignores ordinary changes of level", () => {
    expect(run([1, 2, 3, 4, 3, 2])).toEqual([]);
    expect(run([2, 1, 2, 2, 1])).toEqual([]);
  });

  it("needs the four presses within 4 seconds", () => {
    expect(run([2, 1, 2, 1, 2], 1_500)).toEqual([]);
  });

  it("starts again from a press that repeats the direction", () => {
    // − − then + − + : the second − opens the sequence that completes.
    expect(run([3, 2, 1, 2, 1, 2])).toEqual([5]);
  });

  it("breaks on a jump of more than one level", () => {
    expect(run([2, 1, 2, 4, 3, 4])).toEqual([]);
  });

  it("fires once, then needs a full new sequence", () => {
    expect(run([2, 1, 2, 1, 2, 1, 2])).toEqual([4]);
    expect(run([2, 1, 2, 1, 2, 1, 2, 1, 2])).toEqual([4, 8]);
  });

  it("does nothing without a previous level", () => {
    expect(trackAssistChange([], null, 2, 0)).toEqual({ steps: [], triggered: false });
  });
});
