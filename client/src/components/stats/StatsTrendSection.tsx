import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useT } from "@/i18n/provider";
import type { Metric, Period, StatsChartDatum } from "./chartData";
import { fmt } from "@/lib/format-number";

type StatsTrendSectionProps = {
  period: Period;
  metric: Metric;
  periodLabels: Record<Period, string>;
  metricLabels: Record<Metric, string>;
  chartData: StatsChartDatum[];
  onPeriodChange: (period: Period) => void;
  onMetricChange: (metric: Metric) => void;
};

export function StatsTrendSection({
  period,
  metric,
  periodLabels,
  metricLabels,
  chartData,
  onPeriodChange,
  onMetricChange,
}: StatsTrendSectionProps) {
  const t = useT();

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">
          {t("stats.chart.title")}
        </h2>
      </div>

      <nav className="flex items-center border-b border-surface-low">
        {(Object.keys(periodLabels) as Period[]).map((nextPeriod) => (
          <button
            key={nextPeriod}
            type="button"
            aria-pressed={nextPeriod === period}
            onClick={() => onPeriodChange(nextPeriod)}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              nextPeriod === period
                ? "border-b-2 border-primary-light font-bold text-primary-light"
                : "text-text-muted hover:text-text"
            }`}
          >
            {periodLabels[nextPeriod]}
          </button>
        ))}
      </nav>

      <div className="flex gap-2">
        {(Object.keys(metricLabels) as Metric[]).map((nextMetric) => (
          <button
            key={nextMetric}
            type="button"
            aria-pressed={nextMetric === metric}
            onClick={() => onMetricChange(nextMetric)}
            className={`rounded-lg px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
              nextMetric === metric
                ? "bg-primary/20 text-primary-light"
                : "bg-surface-high text-text-muted"
            }`}
          >
            {nextMetric === "km"
              ? t("stats.chart.metricShort.km")
              : nextMetric === "co2"
                ? t("stats.chart.metricShort.co2")
                : t("stats.chart.metricShort.eur")}
          </button>
        ))}
      </div>

      {/* Daily totals are discrete, so bars rather than a spline; the unit sits in the
          caption so integer ticks stay short and never wrap (critique F25). */}
      <div className="rounded-xl bg-surface-low p-4">
        <p className="mb-2 text-xs font-bold text-text-muted">{metricLabels[metric]}</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--color-text-muted)", fontSize: 11, fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              interval={period === "month" ? 4 : 0}
            />
            <YAxis
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={36}
              allowDecimals={false}
              tickFormatter={(value) => fmt(Number(value), 0)}
            />
            <Tooltip
              cursor={{ fill: "var(--color-surface-high)" }}
              contentStyle={{
                backgroundColor: "var(--color-surface-container)",
                border: "1px solid var(--color-surface-high)",
                borderRadius: 8,
                fontSize: 12,
              }}
              labelStyle={{ color: "var(--color-text-muted)", fontWeight: 600 }}
              itemStyle={{ color: "var(--color-primary)" }}
              formatter={(value) => [
                `${fmt(Number(value), metric === "eur" ? 2 : 1)} ${
                  metric === "km"
                    ? t("stats.chart.unit.km")
                    : metric === "co2"
                      ? t("stats.chart.unit.co2")
                      : t("stats.chart.unit.eur")
                }`,
                metricLabels[metric],
              ]}
            />
            <Bar
              dataKey={metric}
              fill="var(--color-primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
