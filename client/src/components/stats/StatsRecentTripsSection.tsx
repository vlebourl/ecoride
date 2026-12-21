import { Link } from "react-router";
import { Bike, ChevronRight } from "lucide-react";
import type { Trip } from "@ecoride/shared/types";
import { formatDayMonthTime } from "@/lib/format-utils";
import { tripLabelKey } from "@/lib/trip-utils";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { RECENT_TRIPS_LIMIT, TRIP_HISTORY_PATH } from "@/lib/trip-history";

type StatsRecentTripsSectionProps = {
  /** Every trip, newest first. Only the first RECENT_TRIPS_LIMIT are listed here. */
  trips: Trip[];
  userTimezone?: string;
  onSelectTrip: (trip: Trip) => void;
};

/**
 * The latest trips, without a nested scroller: the full list lives on its own
 * page (critique F16).
 */
export function StatsRecentTripsSection({
  trips,
  userTimezone,
  onSelectTrip,
}: StatsRecentTripsSectionProps) {
  const t = useT();
  const recent = trips.slice(0, RECENT_TRIPS_LIMIT);

  return (
    <section className="space-y-4">
      <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">
        {t("stats.recent.title")}
      </h3>
      {trips.length === 0 ? (
        <p className="text-center text-sm text-text-muted">{t("stats.recent.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {recent.map((trip) => (
            <li key={trip.id}>
              <TripListItem trip={trip} userTimezone={userTimezone} onSelect={onSelectTrip} />
            </li>
          ))}
        </ul>
      )}
      {trips.length > RECENT_TRIPS_LIMIT && (
        <Link
          to={TRIP_HISTORY_PATH}
          className="flex min-h-11 items-center justify-center gap-1 rounded-xl text-sm font-bold text-primary-light"
        >
          {t("stats.recent.seeAll", { count: trips.length })}
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

export function TripListItem({
  trip,
  userTimezone,
  onSelect,
}: {
  trip: Trip;
  userTimezone?: string;
  onSelect: (trip: Trip) => void;
}) {
  const t = useT();

  return (
    <button
      type="button"
      onClick={() => onSelect(trip)}
      className="flex w-full items-center justify-between rounded-xl bg-surface-low p-4 text-left transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-high">
          <Bike size={20} className="text-primary-light" />
        </div>
        <div>
          <p className="text-sm font-bold">{t(tripLabelKey(trip.startedAt))}</p>
          <p className="text-xs font-medium text-on-surface-variant">
            {formatDayMonthTime(trip.startedAt, userTimezone)}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-bold text-primary-light">
          +{fmt(Number(trip.distanceKm), 1)} {t("stats.recent.kmSuffix")}
        </p>
        <p className="text-xs font-bold uppercase tracking-tighter text-on-surface-variant">
          {fmt(trip.co2SavedKg, 1)} {t("stats.recent.co2Suffix")}
        </p>
      </div>
    </button>
  );
}
