import { useState } from "react";
import { useLeaderboard } from "@/hooks/queries";
import { useSession } from "@/lib/auth";
import { PageHeader } from "@/components/layout/PageHeader";
import { CommunityImpactBanner } from "@/components/leaderboard/CommunityImpactBanner";
import { CommunityChart } from "@/components/leaderboard/CommunityChart";
import { LeaderboardControls } from "@/components/leaderboard/LeaderboardControls";
import { LeaderboardPodium } from "@/components/leaderboard/LeaderboardPodium";
import { LeaderboardRanking } from "@/components/leaderboard/LeaderboardRanking";
import { LeaderboardEmpty } from "@/components/leaderboard/LeaderboardEmpty";
import { useT } from "@/i18n/provider";
import type { StatsPeriod, LeaderboardCategory } from "@ecoride/shared/api-contracts";
import type { TranslationKey } from "@/i18n/locales/fr";
import {
  CATEGORY_LABEL_KEYS,
  CATEGORY_UNIT_KEYS,
  VISIBLE_RANKS,
  formatScore,
  splitRanking,
} from "@/lib/leaderboard-format";

const categorySubtitleKeys: Record<LeaderboardCategory, TranslationKey> = {
  co2: "leaderboard.subtitle.co2",
  streak: "leaderboard.subtitle.streak",
  trips: "leaderboard.subtitle.trips",
  speed: "leaderboard.subtitle.speed",
  money: "leaderboard.subtitle.money",
  distance: "leaderboard.subtitle.distance",
};

const periodSuffixKeys: Record<StatsPeriod, TranslationKey> = {
  day: "leaderboard.periodSuffix.day",
  week: "leaderboard.periodSuffix.week",
  month: "leaderboard.periodSuffix.month",
  year: "leaderboard.periodSuffix.year",
  all: "leaderboard.periodSuffix.all",
};

export function LeaderboardPage() {
  const t = useT();
  const { data: session } = useSession();
  const [period, setPeriod] = useState<StatsPeriod>("all");
  const [category, setCategory] = useState<LeaderboardCategory>("co2");
  const [expanded, setExpanded] = useState(false);
  const { data, isPending } = useLeaderboard(period, category);

  if (isPending || !data) {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        role="status"
        aria-label={t("leaderboard.loadingAria")}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const currentUserId = session?.user?.id;
  const entries = data.entries ?? [];
  const { podium, list, hiddenCount, ownHidden } = splitRanking(entries, currentUserId, expanded);
  const score = (v: number) => formatScore(category, v, t);

  return (
    <>
      <PageHeader
        title={t("leaderboard.header.title")}
        subtitle={`${t(categorySubtitleKeys[category])}${t(periodSuffixKeys[period])}`}
      />

      {/* Landscape: ranking on the left, community impact on the right. */}
      <div className="px-6 pb-6 land:grid land:grid-cols-2 land:items-start land:gap-6">
        <div className="min-w-0">
          <LeaderboardControls
            period={period}
            category={category}
            onPeriodChange={setPeriod}
            onCategoryChange={setCategory}
          />

          {entries.length === 0 ? (
            <LeaderboardEmpty period={period} />
          ) : (
            <>
              <LeaderboardPodium
                entries={podium}
                currentUserId={currentUserId}
                formatScore={score}
              />
              <LeaderboardRanking
                list={list}
                hiddenCount={hiddenCount}
                collapsible={entries.length > VISIBLE_RANKS}
                ownHidden={ownHidden}
                expanded={expanded}
                onToggle={() => setExpanded((v) => !v)}
                currentUserId={currentUserId}
                formatScore={score}
              />
            </>
          )}
        </div>

        <section className="mt-8 min-w-0 space-y-4 land:mt-2">
          <CommunityImpactBanner period={period} />
          <CommunityChart
            period={period}
            category={category}
            unit={t(CATEGORY_UNIT_KEYS[category])}
            categoryLabel={t(CATEGORY_LABEL_KEYS[category])}
            formatScore={score}
          />
        </section>
      </div>
    </>
  );
}
