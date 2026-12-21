import { BatteryFull, BatteryLow, BatteryMedium, BatteryWarning } from "lucide-react";
import { useT } from "@/i18n/provider";
import { batteryTone, type BatteryTone } from "@/lib/battery-tone";
import { fmt } from "@/lib/format-number";

const CHIP_CLASS: Record<BatteryTone, string> = {
  ok: "bg-primary/20 text-primary-light",
  low: "bg-warning/20 text-warning",
  critical: "bg-danger/20 text-danger",
};

export function BatteryIcon({ percent, size }: { percent: number; size: number }) {
  const tone = batteryTone(percent);
  if (tone === "critical") return <BatteryWarning size={size} aria-hidden />;
  if (tone === "low") return <BatteryLow size={size} aria-hidden />;
  return percent >= 80 ? (
    <BatteryFull size={size} aria-hidden />
  ) : (
    <BatteryMedium size={size} aria-hidden />
  );
}

interface BatteryIndicatorProps {
  /** Estimated battery percentage 0–100, or null when unknown (component hides). */
  percent: number | null;
  /** Estimated remaining range in km, or null. */
  rangeKm: number | null;
  /** True when rangeKm is rescaled from past trips rather than the bike's own figure. */
  learned?: boolean;
}

/**
 * The bike only reports a remaining range; the percentage is that range over the
 * bike's maximum (parseRidePacket). So the range leads and the percentage
 * follows, marked as an estimate, instead of reading as a measured charge
 * (critique F7). The battery glyph, not a triangle, marks the range: the
 * triangle also marked Off-Road (F6).
 */
export function BatteryIndicator({ percent, rangeKm, learned }: BatteryIndicatorProps) {
  const t = useT();
  if (percent == null) return null;
  const tone = batteryTone(percent);
  const estimated = t("trip.dashboard.batteryEstimated", { percent: fmt(percent, 0) });
  if (rangeKm == null) {
    return (
      <div
        className="flex flex-col items-center leading-tight"
        data-testid="battery-indicator"
        data-tone={tone}
      >
        <span
          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-bold ${CHIP_CLASS[tone]}`}
        >
          <BatteryIcon percent={percent} size={16} />
          {estimated}
        </span>
      </div>
    );
  }
  const km = fmt(rangeKm, 0);
  return (
    <div
      className="flex flex-col items-center leading-tight"
      data-testid="battery-indicator"
      data-tone={tone}
      role="img"
      aria-label={t("trip.dashboard.rangeAria", { km, percent: fmt(percent, 0) })}
    >
      <span
        aria-hidden
        className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-bold tabular-nums ${CHIP_CLASS[tone]}`}
      >
        <BatteryIcon percent={percent} size={16} />
        {learned && "≈ "}
        {km} {t("trip.dashboard.km")}
      </span>
      <span aria-hidden className="mt-0.5 text-xs font-medium text-text-muted tabular-nums">
        {estimated}
      </span>
    </div>
  );
}
