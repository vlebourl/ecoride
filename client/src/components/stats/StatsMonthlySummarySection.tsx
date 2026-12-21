import type { ReactNode } from "react";
import { Bike } from "lucide-react";
import { formatMonthYear } from "@/lib/format-utils";
import { useT } from "@/i18n/provider";
import { fmt, fmtMoney } from "@/lib/format-number";
import { StatTile } from "./StatTile";

type StatsMonthlySummarySectionProps = {
  summary: {
    totalDistanceKm: number;
    totalCo2SavedKg: number;
    totalMoneySavedEur: number;
  };
  userTimezone?: string;
  /** Rendered under the tiles (the "how is this calculated" link). */
  footer?: ReactNode;
};

export function StatsMonthlySummarySection({
  summary,
  userTimezone,
  footer,
}: StatsMonthlySummarySectionProps) {
  const t = useT();

  return (
    <section className="space-y-4" aria-labelledby="stats-month-title">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
          {t("stats.monthly.caption")}
        </span>
        <h2 id="stats-month-title" className="text-3xl font-extrabold tracking-tight">
          {formatMonthYear(new Date(), userTimezone)}
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatTile
          size="hero"
          className="col-span-2"
          label={t("stats.monthly.totalDistance")}
          value={fmt(summary.totalDistanceKm, 0)}
          unit={t("stats.chart.unit.km")}
          icon={<Bike size={20} className="shrink-0 text-primary-light" aria-hidden="true" />}
          testId="stats-tile-distance"
        />
        <StatTile
          label={t("stats.monthly.co2Saved")}
          value={fmt(summary.totalCo2SavedKg, 0)}
          unit={t("stats.chart.unit.co2")}
          testId="stats-tile-co2"
        />
        <StatTile
          label={t("stats.monthly.savings")}
          value={fmtMoney(summary.totalMoneySavedEur)}
          testId="stats-tile-money"
        />
      </div>
      {footer}
    </section>
  );
}
