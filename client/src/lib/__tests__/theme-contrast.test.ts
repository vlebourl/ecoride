import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Secondary text and the filled red under white text used to sit just under
// WCAG AA (text-dim 4.47:1 on the page, white on danger 3.27:1): critique F28/F29.
const css = readFileSync(resolve(__dirname, "../../app.css"), "utf8");

function token(name: string): string {
  const match = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match?.[1]) throw new Error(`token ${name} not found`);
  return match[1];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("theme contrast", () => {
  it.each(["text-muted", "text-dim"])(
    "%s clears 4.5:1 on bg, surface and surface-container",
    (fg) => {
      for (const bg of ["bg", "surface", "surface-container"]) {
        expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  // Critique F47: text-dim on surface-high (manual-entry placeholders, idle
  // light buttons) was 3.8:1.
  it.each(["surface-low", "surface-elevated", "surface-high"])(
    "text-muted and text-dim clear 4.5:1 on %s",
    (bg) => {
      for (const fg of ["text-muted", "text-dim"]) {
        expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
      }
    },
  );

  it("text-muted clears 4.5:1 on surface-highest", () => {
    expect(contrast(token("text-muted"), token("surface-highest"))).toBeGreaterThanOrEqual(4.5);
  });

  it("white text clears 4.5:1 on the filled danger red", () => {
    expect(contrast("#ffffff", token("danger-fill"))).toBeGreaterThanOrEqual(4.5);
  });
});
