import { afterEach, describe, expect, it } from "vitest";
import { fmt, fmtMoney, setNumberLocale } from "../format-number";

// Normalise the narrow no-break spaces Intl uses as French separators.
const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, " ");

describe("format-number", () => {
  afterEach(() => setNumberLocale("fr"));

  it("uses a comma and grouped thousands in French", () => {
    setNumberLocale("fr");
    expect(fmt(6.4, 1)).toBe("6,4");
    expect(plain(fmt(12345.6, 0))).toBe("12 346");
    expect(plain(fmtMoney(3.5))).toBe("3,50 €");
  });

  it("uses a point in English", () => {
    setNumberLocale("en");
    expect(fmt(6.4, 1)).toBe("6.4");
    expect(fmt(12345.6, 0)).toBe("12,346");
    expect(fmtMoney(3.5)).toBe("€3.50");
  });

  it("keeps a fixed number of decimals", () => {
    expect(fmt(1, 1)).toBe("1,0");
    expect(fmt(0.934, 2)).toBe("0,93");
  });
});
