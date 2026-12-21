import type { ChallengeProgressDto } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";

interface ChallengeCardProps {
  period: "week" | "month";
  progress: ChallengeProgressDto;
  compact?: boolean;
}

export function ChallengeCard({ period, progress, compact = false }: ChallengeCardProps) {
  const t = useT();
  const pct = Math.min(100, Math.round((progress.distanceKm / progress.goalKm) * 100));
  const title = t(`badges.challenge.${period}` as Parameters<typeof t>[0]);

  return (
    <section className="space-y-2 rounded-xl bg-surface-low p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">
          {title}
        </h3>
        <p className="shrink-0 text-sm font-bold tabular-nums text-text">
          {fmt(progress.distanceKm, 0)} / {fmt(progress.goalKm, 0)} km
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={title}
        className="h-2 overflow-hidden rounded-full bg-surface-highest"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>

      {!compact && (
        // Each figure carries its unit, so "6 · 3 · 7,4" no longer reads as a code (critique F17).
        <p className="text-xs text-text-muted">
          {t(progress.tripCount > 1 ? "badges.challenge.tripsMany" : "badges.challenge.tripsOne", {
            count: progress.tripCount,
          })}
          {" · "}
          {t(
            progress.activeDays > 1
              ? "badges.challenge.activeDaysMany"
              : "badges.challenge.activeDaysOne",
            { count: progress.activeDays },
          )}
          {" · "}
          {t("badges.challenge.co2", { value: fmt(progress.co2Kg, 1) })}
        </p>
      )}
    </section>
  );
}
