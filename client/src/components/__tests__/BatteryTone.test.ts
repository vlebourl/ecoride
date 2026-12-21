import { describe, expect, it } from "vitest";
import { batteryTone } from "@/lib/battery-tone";

describe("batteryTone", () => {
  it("is ok from 30% up", () => {
    expect(batteryTone(100)).toBe("ok");
    expect(batteryTone(30)).toBe("ok");
  });
  it("is low from 15% to just under 30%", () => {
    expect(batteryTone(29)).toBe("low");
    expect(batteryTone(15)).toBe("low");
  });
  it("is critical under 15%", () => {
    expect(batteryTone(14)).toBe("critical");
    expect(batteryTone(0)).toBe("critical");
  });
});
