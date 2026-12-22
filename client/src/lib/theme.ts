/**
 * Colour theme, chosen in the settings (Vincent: « un thème violet, activable
 * dans les settings »). Kept on the device like the language: it is a matter
 * of taste for this phone, and a profile column would need a migration that
 * auto-applies on deploy.
 *
 * The palettes live in app.css: green is the default `@theme`, violet
 * overrides the same variables under `:root[data-theme="violet"]`.
 */
export const THEMES = ["green", "violet"] as const;
export type Theme = (typeof THEMES)[number];

const STORAGE_KEY = "ecoride-theme";

/** Browser chrome colour (status bar of the installed PWA), the theme's --color-bg. */
const CHROME_COLOR: Record<Theme, string> = {
  green: "#1e272e",
  violet: "#1c1a26",
};

export function getTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return (THEMES as readonly string[]).includes(stored ?? "") ? (stored as Theme) : "green";
  } catch {
    return "green";
  }
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === "green") delete root.dataset.theme;
  else root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CHROME_COLOR[theme]);
}

export function setTheme(theme: Theme): void {
  try {
    if (theme === "green") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // storage unavailable — the theme still applies until the next launch
  }
  applyTheme(theme);
}
