import { useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import {
  useAchievements,
  useChartTrips,
  useAllTrips,
  useDashboardSummary,
  useProfile,
} from "@/hooks/queries";
import { PageHeader } from "@/components/layout/PageHeader";
import { useT } from "@/i18n/provider";
import { ALL_BADGES_ANCHOR } from "@/lib/badge-progress";
import { StatsBadgesSection } from "@/components/stats/StatsBadgesSection";
import {
  buildChartData,
  getDayLabels,
  getMetricLabels,
  getMonthLabels,
  getPeriodLabels,
  type Metric,
  type Period,
} from "@/components/stats/chartData";
import { CalculationInfo } from "@/components/stats/CalculationInfo";
import { StatsChallengesSection } from "@/components/stats/StatsChallengesSection";
import { StatsMonthlySummarySection } from "@/components/stats/StatsMonthlySummarySection";
import { StatsRecentTripsSection } from "@/components/stats/StatsRecentTripsSection";
import { StatsTrendSection } from "@/components/stats/StatsTrendSection";
import { useTripDetailSheet } from "@/components/stats/useTripDetailSheet";

export function StatsPage() {
  const t = useT();
  const periodLabels = useMemo(() => getPeriodLabels(t), [t]);
  const metricLabels = useMemo(() => getMetricLabels(t), [t]);
  const dayLabels = useMemo(() => getDayLabels(t), [t]);
  const monthLabels = useMemo(() => getMonthLabels(t), [t]);
  const [period, setPeriod] = useState<Period>("week");
  const [metric, setMetric] = useState<Metric>("km");
  const { data: summary, isPending: summaryLoading } = useDashboardSummary("month");
  // All-time totals drive the progress shown on locked badges (critique F4).
  const { data: allTime } = useDashboardSummary("all");
  const { data: tripsData, isPending: tripsLoading } = useAllTrips();
  const { data: chartTripsData, isPending: chartLoading } = useChartTrips(period);
  const { data: achievements, isPending: achievementsLoading } = useAchievements();
  const { data: profileData } = useProfile();
  const userTimezone = profileData?.user.timezone ?? undefined;
  const { openTrip, feedbackBanner, sheet } = useTripDetailSheet(userTimezone);

  const isPending = summaryLoading || tripsLoading || chartLoading || achievementsLoading;
  const trips = tripsData?.trips ?? [];
  const chartTrips = useMemo(() => chartTripsData ?? [], [chartTripsData]);

  const chartData = useMemo(
    () => buildChartData(chartTrips, period, dayLabels, monthLabels),
    [chartTrips, period, dayLabels, monthLabels],
  );

  // Profil and Accueil link to /stats#badges (critique F3). Deferred one frame so
  // the shell's scroll restoration for this route runs first.
  useEffect(() => {
    if (isPending || window.location.hash !== `#${ALL_BADGES_ANCHOR}`) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(ALL_BADGES_ANCHOR)?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isPending]);

  if (isPending || !summary) {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        role="status"
        aria-label={t("stats.loadingAria")}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      {feedbackBanner}

      <PageHeader title={t("stats.header.title")} />

      <div className="space-y-12 px-6 pb-6 land:space-y-8">
        {summary.tripCount === 0 ? (
          <div className="flex flex-col items-center justify-center gap-6 py-20 land:py-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
              <BarChart3 size={40} className="text-primary-light" />
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="text-xl font-bold">{t("stats.empty.title")}</h2>
              <p className="max-w-xs text-sm text-text-muted">{t("stats.empty.body")}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Landscape: sections side by side instead of one stretched column (critique F29). */}
            <div className="space-y-12 land:grid land:grid-cols-2 land:items-start land:gap-6 land:space-y-0">
              <StatsMonthlySummarySection
                summary={summary}
                userTimezone={userTimezone}
                footer={<CalculationInfo consumptionL100={profileData?.user.consumptionL100} />}
              />
              <StatsTrendSection
                period={period}
                metric={metric}
                periodLabels={periodLabels}
                metricLabels={metricLabels}
                chartData={chartData}
                onPeriodChange={setPeriod}
                onMetricChange={setMetric}
              />
            </div>
            <div className="space-y-12 land:grid land:grid-cols-2 land:items-start land:gap-6 land:space-y-0">
              <StatsRecentTripsSection
                trips={trips}
                userTimezone={userTimezone}
                onSelectTrip={openTrip}
              />
              {summary.challenges && <StatsChallengesSection challenges={summary.challenges} />}
            </div>
          </>
        )}

        <StatsBadgesSection achievements={achievements ?? []} stats={allTime} />
      </div>

      {sheet}
    </>
  );
}
