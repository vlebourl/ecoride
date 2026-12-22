import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useCommunityTimeline } from "@/hooks/queries";
import { useI18n, useT } from "@/i18n/provider";
import type { StatsPeriod, LeaderboardCategory } from "@ecoride/shared/api-contracts";
import { fmt } from "@/lib/format-number";
import { MAX_X_TICKS, pickTicks } from "@/lib/leaderboard-format";

interface Props {
  period: StatsPeriod;
  category: LeaderboardCategory;
  unit: string;
  categoryLabel: string;
  /** Full score with unit, for the tooltip. */
  formatScore: (v: number) => string;
}

interface TooltipPayloadItem {
  value?: number;
  payload?: { label?: string };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  formatScore: (v: number) => string;
}

const DATE_TAG = { fr: "fr-FR", en: "en-GB" } as const;

function formatDateLabel(dateStr: string, period: StatsPeriod, tag: string): string {
  const date = new Date(dateStr + "T00:00:00Z");
  if (period === "all") {
    return date.toLocaleDateString(tag, { month: "short", timeZone: "UTC" });
  }
  if (period === "week") {
    return date.toLocaleDateString(tag, { weekday: "short", timeZone: "UTC" });
  }
  // month: just the day number
  return String(date.getUTCDate());
}

function CustomTooltip({ active, payload, formatScore }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-lg border border-border bg-surface-high px-3 py-2 shadow-lg">
      <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
        {item?.payload?.label}
      </p>
      <p className="text-sm font-black text-primary-light">{formatScore(item?.value ?? 0)}</p>
    </div>
  );
}

const TICK_FILL = "var(--color-text-muted)";
// Theme variables: the SVG attributes recharts writes take var().
const LINE = "var(--color-primary-light)";

export function CommunityChart({ period, category, unit, categoryLabel, formatScore }: Props) {
  const t = useT();
  const { locale } = useI18n();
  const { data, isPending } = useCommunityTimeline(period, category);

  if (isPending || !data) {
    return (
      <div className="rounded-xl bg-surface-low p-4" data-testid="community-chart-skeleton">
        <div className="mb-3 h-3 w-32 animate-pulse rounded bg-surface-high" />
        <div className="h-40 animate-pulse rounded-lg bg-surface-high" />
      </div>
    );
  }

  const tag = DATE_TAG[locale];
  const points = data.points.map((p) => ({
    date: p.date,
    label: formatDateLabel(p.date, period, tag),
    value: p.value,
  }));
  const ticks = pickTicks(
    points.map((p) => p.date),
    MAX_X_TICKS[period],
  );

  return (
    <section className="rounded-xl bg-surface-low p-4" data-testid="community-chart">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">
        {t("community.chart.title")}
        {" · "}
        <span className="text-primary-light">{categoryLabel}</span>
        <span className="font-medium normal-case tracking-normal"> ({unit})</span>
      </h2>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="communityChartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={LINE} stopOpacity={0.25} />
              <stop offset="100%" stopColor={LINE} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            ticks={ticks}
            interval={0}
            tickFormatter={(d) => formatDateLabel(String(d), period, tag)}
            tick={{ fill: TICK_FILL, fontSize: 11, fontWeight: 600 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fill: TICK_FILL, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
            allowDecimals={false}
            tickCount={4}
            tickFormatter={(v) => fmt(Number(v), 0)}
          />
          <Tooltip
            content={<CustomTooltip formatScore={formatScore} />}
            cursor={{ stroke: LINE, strokeWidth: 1, strokeDasharray: "4 4" }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={LINE}
            strokeWidth={2}
            fill="url(#communityChartGradient)"
            dot={false}
            activeDot={{ r: 4, fill: LINE, stroke: "var(--color-bg)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </section>
  );
}
