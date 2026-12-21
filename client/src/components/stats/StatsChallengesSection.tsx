import type { ChallengeProgressDto } from "@ecoride/shared/types";
import { ChallengeCard } from "@/components/badges/ChallengeCard";
import { useT } from "@/i18n/provider";

type StatsChallengesSectionProps = {
  challenges: { week: ChallengeProgressDto; month: ChallengeProgressDto };
};

export function StatsChallengesSection({ challenges }: StatsChallengesSectionProps) {
  const t = useT();

  return (
    <section className="space-y-4" aria-labelledby="stats-challenges-title">
      <h2
        id="stats-challenges-title"
        className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant"
      >
        {t("stats.challenges.title")}
      </h2>
      <div className="space-y-3">
        <ChallengeCard period="week" progress={challenges.week} />
        <ChallengeCard period="month" progress={challenges.month} />
      </div>
    </section>
  );
}
