import { useEffect } from "react";
import { CheckCircle2, Info, X } from "lucide-react";
import { BADGES, type BadgeId, type Trip } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { badgeNameKey } from "@/lib/badge-progress";

/** How long the "trip saved" card stays up before it clears itself. */
export const TRIP_SAVED_CARD_MS = 5000;

export type TripOutcome =
  | { kind: "saved"; trip: Trip; newBadges: BadgeId[] }
  | { kind: "tooShort"; distanceKm: number; canSaveAnyway: boolean };

interface TripOutcomeCardProps {
  outcome: TripOutcome;
  onDismiss: () => void;
  onSaveAnyway: () => void;
}

/**
 * What happened to the trip that just ended. A save used to drop the rider back
 * on the idle screen with nothing said (critique F6), and an auto-stopped trip
 * too short to keep vanished just as silently (F12).
 */
export function TripOutcomeCard({ outcome, onDismiss, onSaveAnyway }: TripOutcomeCardProps) {
  const t = useT();

  useEffect(() => {
    if (outcome.kind !== "saved") return;
    const id = setTimeout(onDismiss, TRIP_SAVED_CARD_MS);
    return () => clearTimeout(id);
  }, [outcome, onDismiss]);

  const close = (
    <button
      type="button"
      onClick={onDismiss}
      aria-label={t("trip.outcome.dismissAria")}
      className="-my-1 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted active:scale-95 active:bg-surface-high"
    >
      <X size={18} aria-hidden />
    </button>
  );

  if (outcome.kind === "tooShort") {
    return (
      <div
        role="status"
        data-testid="trip-outcome"
        data-kind="tooShort"
        className="mx-6 mt-3 rounded-2xl border border-surface-highest bg-surface-container p-4"
      >
        <div className="flex items-start gap-3">
          <Info size={20} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-text">{t("trip.outcome.tooShortTitle")}</p>
            <p className="mt-0.5 text-xs text-text-muted">
              {t("trip.outcome.tooShortBody", { km: fmt(outcome.distanceKm, 2) })}
            </p>
          </div>
          {close}
        </div>
        {outcome.canSaveAnyway && (
          <button
            type="button"
            onClick={onSaveAnyway}
            className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-sm font-bold text-primary-light active:scale-95"
          >
            {t("trip.outcome.saveAnyway")}
          </button>
        )}
      </div>
    );
  }

  const { trip, newBadges } = outcome;
  const firstBadge = newBadges[0] ? BADGES[newBadges[0]] : undefined;
  const firstBadgeName = newBadges[0] ? t(badgeNameKey(newBadges[0])) : "";
  return (
    <div
      role="status"
      data-testid="trip-outcome"
      data-kind="saved"
      className="mx-6 mt-3 rounded-2xl border border-primary/30 bg-primary/10 p-4 land:p-3"
    >
      <div className="flex items-center gap-3">
        <CheckCircle2 size={20} className="shrink-0 text-primary-light" aria-hidden />
        <p className="flex-1 text-sm font-bold text-text">{t("trip.outcome.savedTitle")}</p>
        {close}
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
        <OutcomeFigure value={fmt(trip.distanceKm, 1)} label={t("trip.dashboard.km")} />
        <OutcomeFigure value={fmt(trip.co2SavedKg, 1)} label={t("trip.dashboard.co2Unit")} />
        <OutcomeFigure value={fmt(trip.moneySavedEur, 2)} label="€" />
      </dl>
      {firstBadge && (
        <p
          className="mt-3 rounded-xl bg-surface-container px-3 py-2 text-sm font-semibold text-text"
          data-testid="trip-outcome-badge"
        >
          <span aria-hidden>{firstBadge.icon} </span>
          {newBadges.length > 1
            ? t("trip.outcome.badgesMany", {
                badge: firstBadgeName,
                count: String(newBadges.length - 1),
              })
            : t("trip.outcome.badgeOne", { badge: firstBadgeName })}
        </p>
      )}
    </div>
  );
}

function OutcomeFigure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs font-bold uppercase text-text-muted">{label}</dt>
      <dd className="text-2xl font-black tracking-tighter text-primary-light tabular-nums land:text-xl">
        {value}
      </dd>
    </div>
  );
}
