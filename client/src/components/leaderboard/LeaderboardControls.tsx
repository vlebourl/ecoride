import type { StatsPeriod, LeaderboardCategory } from "@ecoride/shared/api-contracts";
import type { TranslationKey } from "@/i18n/locales/fr";
import { useT } from "@/i18n/provider";
import { CATEGORY_LABEL_KEYS, LEADERBOARD_CATEGORIES } from "@/lib/leaderboard-format";

const PERIODS: { value: StatsPeriod; key: TranslationKey }[] = [
  { value: "week", key: "leaderboard.period.week" },
  { value: "month", key: "leaderboard.period.month" },
  { value: "all", key: "leaderboard.period.all" },
];

interface Props {
  period: StatsPeriod;
  category: LeaderboardCategory;
  onPeriodChange: (period: StatsPeriod) => void;
  onCategoryChange: (category: LeaderboardCategory) => void;
}

/**
 * Period and category switchers. The category control is a labelled text
 * segmented control (F21): the active option is filled, bold and underlined,
 * so it does not rely on colour alone, and exposes aria-pressed.
 */
export function LeaderboardControls({ period, category, onPeriodChange, onCategoryChange }: Props) {
  const t = useT();
  return (
    <section className="mt-4 mb-6 flex flex-col gap-3 land:mt-2 land:mb-4">
      <div
        className="flex gap-2"
        data-testid="period-switcher"
        role="group"
        aria-label={t("leaderboard.periodGroupAria")}
      >
        {PERIODS.map(({ value, key }) => {
          const active = value === period;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onPeriodChange(value)}
              className={`flex-1 rounded-lg px-4 py-2.5 text-xs uppercase tracking-wider transition-colors ${
                active
                  ? "bg-primary/20 font-black text-primary-light"
                  : "bg-surface-high font-bold text-text-muted"
              }`}
            >
              {t(key)}
            </button>
          );
        })}
      </div>

      <div
        className="grid grid-cols-3 gap-1 rounded-xl bg-surface-low p-1"
        data-testid="category-switcher"
        role="group"
        aria-label={t("leaderboard.categoryGroupAria")}
      >
        {LEADERBOARD_CATEGORIES.map((value) => {
          const active = value === category;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onCategoryChange(value)}
              className={`min-h-11 rounded-lg px-2 py-2 text-sm whitespace-nowrap transition-colors ${
                active
                  ? "bg-primary/20 font-bold text-primary-light underline decoration-2 underline-offset-4"
                  : "font-medium text-text-muted hover:bg-surface-high"
              }`}
            >
              {t(CATEGORY_LABEL_KEYS[value])}
            </button>
          );
        })}
      </div>
    </section>
  );
}
