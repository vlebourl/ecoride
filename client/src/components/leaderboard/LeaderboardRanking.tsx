import type { LeaderboardEntry } from "@ecoride/shared/api-contracts";
import { useT } from "@/i18n/provider";

interface RowProps {
  entry: LeaderboardEntry;
  isMe: boolean;
  score: string;
  testId?: string;
}

function RankRow({ entry, isMe, score, testId }: RowProps) {
  const t = useT();
  return (
    <div
      data-testid={testId}
      aria-current={isMe ? "true" : undefined}
      className={`flex items-center gap-4 rounded-xl bg-surface-low p-4 transition-colors land:p-3 ${
        isMe ? "ring-2 ring-primary ring-inset" : "hover:bg-surface-container"
      }`}
    >
      <span
        className={`w-7 shrink-0 text-sm font-black tabular-nums ${
          isMe ? "text-primary-light" : "text-text-muted"
        }`}
      >
        {String(entry.rank).padStart(2, "0")}
      </span>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-high land:h-10 land:w-10">
        <span aria-hidden="true" className="text-lg font-bold text-text-muted">
          {entry.name.charAt(0)}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <h4 className="truncate text-sm font-bold">{entry.name}</h4>
        {isMe && (
          <span className="shrink-0 rounded bg-primary/20 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-primary-light">
            {t("leaderboard.you")}
          </span>
        )}
      </div>
      <span className="shrink-0 text-right text-sm font-black text-text">{score}</span>
    </div>
  );
}

interface Props {
  list: LeaderboardEntry[];
  hiddenCount: number;
  /** More ranks exist than the collapsed view shows. */
  collapsible: boolean;
  ownHidden: LeaderboardEntry | null;
  expanded: boolean;
  onToggle: () => void;
  currentUserId: string | undefined;
  formatScore: (value: number) => string;
}

/**
 * Ranks 4 and below. When the current user sits in the collapsed part, their
 * row stays pinned at the bottom of the scroll area (F22).
 */
export function LeaderboardRanking({
  list,
  hiddenCount,
  collapsible,
  ownHidden,
  expanded,
  onToggle,
  currentUserId,
  formatScore,
}: Props) {
  const t = useT();
  return (
    <div className="space-y-3" data-testid="ranking-list">
      {list.map((entry) => (
        <RankRow
          key={entry.userId}
          entry={entry}
          isMe={entry.userId === currentUserId}
          score={formatScore(entry.value)}
        />
      ))}

      {collapsible && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="w-full rounded-xl py-3 text-sm font-bold text-primary-light transition-colors hover:bg-surface-low"
        >
          {expanded
            ? t("leaderboard.showLess")
            : t("leaderboard.showAll", { count: String(hiddenCount) })}
        </button>
      )}

      {ownHidden && (
        <div
          className="sticky bottom-0 z-10 -mx-2 bg-bg/95 px-2 pt-2 pb-3 backdrop-blur"
          role="region"
          aria-label={t("leaderboard.ownRankAria")}
        >
          <RankRow
            entry={ownHidden}
            isMe
            score={formatScore(ownHidden.value)}
            testId="own-rank-row"
          />
        </div>
      )}
    </div>
  );
}
