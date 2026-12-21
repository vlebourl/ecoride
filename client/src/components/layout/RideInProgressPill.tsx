import { Link, useLocation } from "react-router";
import { useAppGpsTracking } from "@/hooks/useGpsTracking";
import { formatTime } from "@/lib/format-utils";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";

/**
 * A ride keeps recording when the rider looks at another tab. This pill says so
 * on every page but the trip screen, and takes them back in one tap (critique F25).
 */
export function RideInProgressPill() {
  const t = useT();
  const { pathname } = useLocation();
  const { state } = useAppGpsTracking();

  if (!state.isTracking || pathname === "/trip") return null;

  return (
    <Link
      to="/trip"
      aria-label={t("ride.inProgressAria")}
      data-testid="ride-in-progress"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 flex min-h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-danger/40 bg-surface/95 px-4 text-sm font-bold text-text shadow-[0_8px_24px_rgba(0,0,0,0.4)] backdrop-blur-xl active:scale-95 land:bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] land:left-[calc(50%+2.5rem)]"
    >
      <span
        aria-hidden
        className={`h-2.5 w-2.5 rounded-full ${state.isPaused ? "bg-warning" : "animate-pulse bg-danger"}`}
      />
      {t("ride.inProgress")}
      <span className="text-text-muted tabular-nums">
        {fmt(state.distanceKm, 1)} km · {formatTime(state.durationSec)}
      </span>
    </Link>
  );
}
