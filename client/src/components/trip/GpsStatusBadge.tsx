import { useT } from "@/i18n/provider";
import type { TranslationKey } from "@/i18n/locales/fr";
import { fmt } from "@/lib/format-number";

export interface GpsStatusBadgeProps {
  uiState: string;
  gpsAccuracy: number | null;
  idleAccuracy: number | null;
  isTracking: boolean;
  gpsStatus: "waiting" | "active" | "denied" | "unavailable";
}

type GpsLook = "precise" | "medium" | "low" | "searching" | "off";

const LABEL: Record<GpsLook, TranslationKey> = {
  precise: "trip.gps.precise",
  medium: "trip.gps.medium",
  low: "trip.gps.low",
  searching: "trip.gps.waiting",
  off: "trip.gps.unavailable",
};

function gpsLook(
  accuracy: number | null,
  isActive: boolean,
  gpsStatus: GpsStatusBadgeProps["gpsStatus"],
): GpsLook {
  if (gpsStatus === "denied" || gpsStatus === "unavailable") return "off";
  if (!isActive || accuracy == null) return "searching";
  if (accuracy < 10) return "precise";
  if (accuracy < 30) return "medium";
  return "low";
}

/**
 * Each state has its own shape, not just its own colour, so it reads in
 * sunlight and for colour-blind riders (critique F21): a filled dot when
 * precise, a half-filled ring when medium, a hollow ring when weak, a
 * pulsing ring while searching and a crossed ring when off.
 */
function GpsMark({ look }: { look: GpsLook }) {
  const base = "inline-block h-3 w-3 shrink-0 rounded-full";
  switch (look) {
    case "precise":
      return <span aria-hidden className={`${base} bg-primary`} />;
    case "medium":
      return (
        <span
          aria-hidden
          className={`${base} border-2 border-warning bg-[linear-gradient(to_top,var(--color-warning)_50%,transparent_50%)]`}
        />
      );
    case "low":
      return <span aria-hidden className={`${base} border-2 border-danger`} />;
    case "searching":
      return <span aria-hidden className={`${base} animate-pulse border-2 border-text-muted`} />;
    case "off":
      return (
        <span
          aria-hidden
          className={`${base} relative border-2 border-danger after:absolute after:top-1/2 after:left-[-2px] after:h-0.5 after:w-3 after:-translate-y-1/2 after:-rotate-45 after:bg-danger`}
        />
      );
  }
}

export function GpsStatusBadge({
  uiState,
  gpsAccuracy,
  idleAccuracy,
  isTracking,
  gpsStatus,
}: GpsStatusBadgeProps) {
  const t = useT();
  const accuracy = uiState === "tracking" ? gpsAccuracy : idleAccuracy;
  const isActive = uiState === "tracking" ? isTracking : gpsStatus === "active";
  const look = gpsLook(accuracy, isActive, gpsStatus);
  const label = gpsStatus === "denied" ? t("trip.gps.denied") : t(LABEL[look]);
  const showAccuracy = look !== "off" && look !== "searching" && accuracy != null;

  return (
    <div
      className="flex shrink-0 items-center gap-1.5 whitespace-nowrap"
      data-testid="gps-status"
      data-look={look}
    >
      <GpsMark look={look} />
      <span className="text-xs font-bold text-text-muted">
        {label}
        {showAccuracy && ` · ${fmt(accuracy, 0)}m`}
      </span>
    </div>
  );
}
