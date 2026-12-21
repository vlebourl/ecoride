import { BatteryFull, BatteryLow, BatteryMedium, BatteryWarning, Triangle } from "lucide-react";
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

export function BatteryIndicator({ percent, rangeKm, learned }: BatteryIndicatorProps) {
  const t = useT();
  if (percent == null) return null;
  const tone = batteryTone(percent);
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
        {percent}%
      </span>
      {rangeKm != null && (
        <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-text-muted">
          <Triangle size={10} aria-hidden />
          {learned && "≈ "}
          {fmt(rangeKm, 0)} {t("trip.dashboard.km")}
        </span>
      )}
    </div>
  );
}
