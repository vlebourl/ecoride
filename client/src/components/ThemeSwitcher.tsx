import { useState } from "react";
import { Palette } from "lucide-react";
import { useT } from "@/i18n/provider";
import { getTheme, setTheme, THEMES, type Theme } from "@/lib/theme";

/** Swatch of each theme's accent, literal so it shows the colour it switches to. */
const SWATCH: Record<Theme, string> = {
  green: "bg-[#2ecc71]",
  violet: "bg-[#a375ff]",
};

/** Settings row: green (default) or violet theme, stored on this device. */
export function ThemeSwitcher() {
  const t = useT();
  const [theme, setThemeState] = useState<Theme>(getTheme);

  const choose = (next: Theme) => {
    setTheme(next);
    setThemeState(next);
  };

  return (
    <div className="flex w-full items-center justify-between gap-3 p-4">
      <div className="flex items-center gap-4">
        <Palette size={20} className="text-text-muted" aria-hidden />
        <span id="theme-row-label" className="text-sm font-medium">
          {t("settings.theme.row")}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby="theme-row-label"
        className="flex gap-1 rounded-xl bg-surface-high p-1"
      >
        {THEMES.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={theme === option}
            onClick={() => choose(option)}
            data-testid={`theme-${option}`}
            className={`flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold active:scale-95 ${
              theme === option ? "bg-surface-highest text-text" : "text-text-muted"
            }`}
          >
            <span className={`h-3.5 w-3.5 rounded-full ${SWATCH[option]}`} aria-hidden />
            {t(`settings.theme.${option}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
