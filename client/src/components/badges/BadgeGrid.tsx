import { BADGES, BADGE_CATEGORIES, type BadgeId } from "@ecoride/shared/types";
import type { Achievement } from "@ecoride/shared/types";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useT } from "@/i18n/provider";
import {
  badgeExplainKey,
  badgeNameKey,
  badgeProgress,
  formatBadgeProgress,
  isNewBadge,
  sortBadges,
  type BadgeProgressStats,
} from "@/lib/badge-progress";
import { BadgeProgressBar } from "./BadgeProgressBar";

const idsByCategory = BADGE_CATEGORIES.map((category) => ({
  category,
  ids: (Object.keys(BADGES) as BadgeId[]).filter((id) => BADGES[id].category === category),
}));

interface BadgeGridProps {
  achievements: Achievement[];
  /** All-time totals, for progress toward locked badges. Without it, no progress is shown. */
  stats?: BadgeProgressStats;
}

export function BadgeGrid({ achievements, stats }: BadgeGridProps) {
  const t = useT();
  const [selectedBadge, setSelectedBadge] = useState<BadgeId | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const unlockedAt = useMemo(
    () => new Map(achievements.map((a) => [a.badgeId, a.unlockedAt] as const)),
    [achievements],
  );
  const categories = useMemo(() => {
    const unlocked = new Set(unlockedAt.keys());
    return idsByCategory.map(({ category, ids }) => ({
      category,
      total: ids.length,
      count: ids.filter((id) => unlocked.has(id)).length,
      ids: sortBadges(ids, unlocked, stats),
    }));
  }, [unlockedAt, stats]);

  const closeBadge = () => {
    setSelectedBadge(null);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!selectedBadge) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedBadge(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedBadge]);

  const selectedProgress =
    selectedBadge && !unlockedAt.has(selectedBadge) ? badgeProgress(selectedBadge, stats) : null;

  return (
    <div className="space-y-6">
      {categories.map(({ category, ids, count, total }) => (
        <section key={category} className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">
              {t(`badges.category.${category}` as Parameters<typeof t>[0])}
            </h3>
            <span className="text-xs font-bold text-text-muted">
              {count}/{total}
            </span>
          </div>
          <ul className="grid grid-cols-4 gap-x-3 gap-y-4 land:grid-cols-8">
            {ids.map((id) => {
              const isUnlocked = unlockedAt.has(id);
              const isNew = isUnlocked && isNewBadge(unlockedAt.get(id));
              const progress = isUnlocked ? null : badgeProgress(id, stats);
              const name = t(badgeNameKey(id));

              return (
                <li key={id}>
                  <button
                    type="button"
                    data-testid={`badge-${id}`}
                    data-unlocked={isUnlocked ? "true" : "false"}
                    onClick={(event) => {
                      triggerRef.current = event.currentTarget;
                      setSelectedBadge(id);
                    }}
                    className="flex w-full flex-col items-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span
                      className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${
                        isUnlocked ? "bg-primary/15" : "bg-surface-high"
                      }`}
                    >
                      {/* Locked: only the icon is dimmed, the name keeps full contrast (critique F4). */}
                      <span
                        className={`text-2xl ${isUnlocked ? "" : "opacity-45 grayscale"}`}
                        aria-hidden="true"
                      >
                        {BADGES[id].icon}
                      </span>
                      {isNew && (
                        <span className="absolute -right-2 -top-2 rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-bold leading-none text-bg">
                          {t("badges.new")}
                        </span>
                      )}
                    </span>
                    <span className="text-center text-xs font-bold leading-tight text-text">
                      {name}
                    </span>
                    {progress && (
                      <>
                        <BadgeProgressBar
                          ratio={progress.ratio}
                          label={name}
                          decorative
                          className="w-12"
                        />
                        <span className="text-[11px] font-medium tabular-nums text-text-muted">
                          {formatBadgeProgress(progress, t("badges.unit.days"))}
                        </span>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {selectedBadge &&
        createPortal(
          <div
            data-no-swipe
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 land:items-center"
            onClick={closeBadge}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="badge-detail-title"
              className="w-full max-w-lg rounded-t-2xl bg-surface-container p-6 pb-10 land:rounded-2xl land:pb-6"
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => {
                if (event.key === "Tab") event.preventDefault();
              }}
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`text-3xl ${unlockedAt.has(selectedBadge) ? "" : "opacity-45 grayscale"}`}
                    aria-hidden="true"
                  >
                    {BADGES[selectedBadge].icon}
                  </span>
                  <h3 id="badge-detail-title" className="text-lg font-bold">
                    {t(badgeNameKey(selectedBadge))}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeBadge}
                  autoFocus
                  aria-label={t("badges.detail.close")}
                  className="rounded-lg p-2 text-text-muted focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X size={20} />
                </button>
              </div>
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-primary-light">
                {t(
                  unlockedAt.has(selectedBadge) ? "badges.detail.unlocked" : "badges.detail.locked",
                )}
              </p>
              <p className="text-sm text-text-muted">{t(badgeExplainKey(selectedBadge))}</p>
              {selectedProgress && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-bold text-text">
                    {t("badges.detail.progress", {
                      value: formatBadgeProgress(selectedProgress, t("badges.unit.days")),
                    })}
                  </p>
                  <BadgeProgressBar
                    ratio={selectedProgress.ratio}
                    label={t(badgeNameKey(selectedBadge))}
                  />
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
