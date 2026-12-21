import { useMemo } from "react";
import { useAllTrips, useProfile } from "@/hooks/queries";
import { PageHeader } from "@/components/layout/PageHeader";
import { TripListItem } from "@/components/stats/StatsRecentTripsSection";
import { useTripDetailSheet } from "@/components/stats/useTripDetailSheet";
import { useT } from "@/i18n/provider";
import { groupTripsByMonth } from "@/lib/trip-history";

/** Every trip, grouped by month, each opening the same detail sheet as Stats (critique F16). */
export function TripHistoryPage() {
  const t = useT();
  const { data: tripsData, isPending } = useAllTrips();
  const { data: profileData } = useProfile();
  const userTimezone = profileData?.user.timezone ?? undefined;
  const { openTrip, feedbackBanner, sheet } = useTripDetailSheet(userTimezone);
  const trips = useMemo(() => tripsData?.trips ?? [], [tripsData]);
  const groups = useMemo(() => groupTripsByMonth(trips, userTimezone), [trips, userTimezone]);

  if (isPending) {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        role="status"
        aria-label={t("stats.loadingAria")}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      {feedbackBanner}
      <PageHeader
        title={t("stats.history.title")}
        subtitle={t(trips.length > 1 ? "stats.history.countMany" : "stats.history.countOne", {
          count: trips.length,
        })}
        back={{ to: "/stats", label: t("stats.history.backAria") }}
      />
      <div className="space-y-8 px-6 pb-6">
        {groups.length === 0 && (
          <p className="text-center text-sm text-text-muted">{t("stats.recent.empty")}</p>
        )}
        {groups.map((group) => (
          <section key={group.label} className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant">
              {group.label}
            </h2>
            <ul className="grid gap-3 land:grid-cols-2">
              {group.trips.map((trip) => (
                <li key={trip.id}>
                  <TripListItem trip={trip} userTimezone={userTimezone} onSelect={openTrip} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {sheet}
    </>
  );
}
