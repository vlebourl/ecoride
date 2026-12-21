import { useId, useMemo } from "react";
import { Link } from "react-router";
import { ChevronRight, Sparkles } from "lucide-react";
import { BADGES, type Achievement } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";
import {
  ALL_BADGES_HREF,
  badgeNameKey,
  formatBadgeProgress,
  nextBadges,
  recentBadges,
  type BadgeProgressStats,
} from "@/lib/badge-progress";
import { BadgeProgressBar } from "./BadgeProgressBar";

interface NextBadgesStripProps {
  achievements: Achievement[];
  stats?: BadgeProgressStats;
  /** Heading level, so the strip fits the page outline. */
  headingLevel?: "h2" | "h3";
}

/**
 * The three locked badges closest to unlock, with progress, plus the badges
 * unlocked this week and a link to the full grid on Stats.
 */
export function NextBadgesStrip({
  achievements,
  stats,
  headingLevel: Heading = "h3",
}: NextBadgesStripProps) {
  const t = useT();
  const titleId = useId();
  const next = useMemo(() => nextBadges(achievements, stats, 3), [achievements, stats]);
  const recent = useMemo(() => recentBadges(achievements), [achievements]);

  return (
    <section
      className="space-y-3 rounded-xl bg-surface-low p-4"
      aria-labelledby={titleId}
      data-testid="next-badges"
    >
      <div className="flex items-center justify-between gap-3">
        <Heading
          id={titleId}
          className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant"
        >
          {t("badges.next.title")}
        </Heading>
        <Link
          to={ALL_BADGES_HREF}
          className="flex min-h-11 items-center gap-1 text-sm font-bold text-primary-light"
        >
          {t("badges.next.all")}
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {recent.length > 0 && (
        <p className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm font-bold text-primary-light">
          <Sparkles size={16} aria-hidden="true" className="shrink-0" />
          <span>
            {recent.length > 1
              ? t("badges.next.newMany", {
                  count: recent.length,
                  badge: t(badgeNameKey(recent[0]!)),
                })
              : t("badges.next.newOne", { badge: t(badgeNameKey(recent[0]!)) })}
          </span>
        </p>
      )}

      {next.length === 0 ? (
        <p className="text-sm text-text-muted">{t("badges.next.empty")}</p>
      ) : (
        <ul className="grid gap-2 land:grid-cols-3">
          {next.map(({ id, progress }) => {
            const name = t(badgeNameKey(id));
            return (
              <li key={id} className="flex items-center gap-3 rounded-lg bg-surface-high p-3">
                <span className="text-2xl opacity-60 grayscale" aria-hidden="true">
                  {BADGES[id].icon}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-bold text-text">{name}</span>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-text-muted">
                      {formatBadgeProgress(progress, t("badges.unit.days"))}
                    </span>
                  </div>
                  <BadgeProgressBar ratio={progress.ratio} label={name} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
