import type { LeaderboardEntry } from "@ecoride/shared/api-contracts";
import { useT } from "@/i18n/provider";

interface Props {
  entries: LeaderboardEntry[];
  currentUserId: string | undefined;
  formatScore: (value: number) => string;
}

const STYLES = {
  1: {
    wrap: "relative mb-4 scale-125",
    avatar:
      "h-20 w-20 border-4 border-primary shadow-[0_0_30px_rgba(84,233,138,0.3)] text-3xl text-primary-light",
    badge: "h-7 w-7 bg-primary font-black text-bg",
    name: "mt-4 text-sm",
  },
  2: {
    wrap: "relative mb-3",
    avatar: "h-16 w-16 border-2 border-text-dim text-2xl text-text-muted",
    badge: "h-6 w-6 bg-surface-high font-bold text-text",
    name: "text-xs",
  },
  3: {
    wrap: "relative mb-3",
    avatar: "h-16 w-16 border-2 border-surface-highest text-2xl text-text-muted",
    badge: "h-6 w-6 bg-surface-highest font-bold text-text",
    name: "text-xs",
  },
} as const;

function PodiumSpot({
  entry,
  place,
  isMe,
  score,
}: {
  entry: LeaderboardEntry;
  place: 1 | 2 | 3;
  isMe: boolean;
  score: string;
}) {
  const t = useT();
  const s = STYLES[place];
  return (
    <li
      className="flex min-w-0 flex-col items-center"
      data-testid={`podium-${place}`}
      data-me={isMe || undefined}
      aria-current={isMe ? "true" : undefined}
    >
      <div className={s.wrap}>
        <div
          className={`flex items-center justify-center overflow-hidden rounded-full bg-surface-high font-bold ${s.avatar} ${
            isMe ? "ring-2 ring-primary-light ring-offset-2 ring-offset-bg" : ""
          }`}
        >
          <span aria-hidden="true">{entry.name.charAt(0)}</span>
        </div>
        <div
          className={`absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border-2 border-surface text-xs ${s.badge}`}
        >
          {place}
        </div>
      </div>
      <span className={`w-full truncate text-center font-bold text-text ${s.name}`}>
        {entry.name}
      </span>
      {isMe && (
        <span className="mt-1 rounded bg-primary/20 px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-primary-light">
          {t("leaderboard.you")}
        </span>
      )}
      <span className="mt-1 text-center text-xs font-black text-primary-light">{score}</span>
    </li>
  );
}

/** Top three, in 2-1-3 order. The current user gets a ring and a « Vous » label (F22). */
export function LeaderboardPodium({ entries, currentUserId, formatScore }: Props) {
  const order: (1 | 2 | 3)[] = [2, 1, 3];
  return (
    <ol className="mb-8 grid grid-cols-3 items-end gap-4 land:mb-6" data-testid="podium">
      {order.map((place) => {
        const entry = entries[place - 1];
        if (!entry) return <li key={place} aria-hidden="true" />;
        return (
          <PodiumSpot
            key={entry.userId}
            entry={entry}
            place={place}
            isMe={entry.userId === currentUserId}
            score={formatScore(entry.value)}
          />
        );
      })}
    </ol>
  );
}
