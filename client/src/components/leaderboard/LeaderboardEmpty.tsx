import { Link } from "react-router";
import { Bike, Trophy } from "lucide-react";
import type { StatsPeriod } from "@ecoride/shared/api-contracts";
import { useT } from "@/i18n/provider";
import { EMPTY_TITLE_KEYS } from "@/lib/leaderboard-format";

/** Compact, period-aware empty ranking with a path to start a ride (F23). */
export function LeaderboardEmpty({ period }: { period: StatsPeriod }) {
  const t = useT();
  return (
    <section
      className="mb-6 flex items-center gap-4 rounded-xl bg-surface-low p-4"
      data-testid="leaderboard-empty"
    >
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <Trophy size={24} className="text-primary-light" aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h3 className="text-base font-bold text-text">{t(EMPTY_TITLE_KEYS[period])}</h3>
          <p className="text-sm text-text-muted">{t("leaderboard.empty.body")}</p>
        </div>
        <Link
          to="/trip"
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-bold text-bg transition-transform active:scale-95"
        >
          <Bike size={16} aria-hidden="true" />
          {t("leaderboard.empty.cta")}
        </Link>
      </div>
    </section>
  );
}
