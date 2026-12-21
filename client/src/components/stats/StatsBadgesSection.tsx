import type { Achievement } from "@ecoride/shared/types";
import { BadgeGrid } from "@/components/badges/BadgeGrid";
import { useT } from "@/i18n/provider";
import { ALL_BADGES_ANCHOR, type BadgeProgressStats } from "@/lib/badge-progress";

type StatsBadgesSectionProps = {
  achievements: Achievement[];
  /** All-time totals, for progress toward locked badges. */
  stats?: BadgeProgressStats;
};

/** The one home of the full badge grid (critique F3); Profil and Accueil link here. */
export function StatsBadgesSection({ achievements, stats }: StatsBadgesSectionProps) {
  const t = useT();

  return (
    <section
      id={ALL_BADGES_ANCHOR}
      aria-labelledby="stats-badges-title"
      className="scroll-mt-20 space-y-4"
    >
      <h2
        id="stats-badges-title"
        className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant"
      >
        {t("stats.badges.title")}
      </h2>
      <BadgeGrid achievements={achievements} stats={stats} />
    </section>
  );
}
