import { Link } from "react-router";
import { BluetoothOff, ChevronRight, Loader2, Sun, SunDim } from "lucide-react";
import { useSuper73 } from "@/hooks/useSuper73";
import { useLearnedRange } from "@/hooks/useBatteryUsage";
import { learnedRemainingKm } from "@/lib/battery-usage";
import { BATTERY_TEXT_CLASS, batteryTone } from "@/lib/battery-tone";
import { MODE_LABELS } from "@/lib/super73-labels";
import { BatteryIcon } from "@/components/trip/BatteryIndicator";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";

/**
 * The Super73 at a glance, wherever the rider lands before a trip: Home and the
 * idle trip screen held sideways (critique F19, F24). The whole card opens the
 * Vehicle page (F23); when the bike is not connected, its one button connects it.
 */
export function BikeStatusCard({ className = "" }: { className?: string }) {
  const t = useT();
  const ble = useSuper73();
  const learnedKm = learnedRemainingKm(ble.rangeKm, useLearnedRange());
  const rangeKm = learnedKm ?? ble.rangeKm;

  if (ble.status === "unsupported") return null;

  const connected = ble.status === "connected";
  const percent = connected ? ble.batteryPercent : null;
  const tone = percent != null ? batteryTone(percent) : "ok";

  return (
    <div
      className={`relative rounded-2xl border border-surface-highest bg-surface-container p-4 ${className}`}
      data-testid="bike-status-card"
      data-connected={connected}
    >
      <Link
        to="/vehicle"
        aria-label={t("bikeCard.openVehicleAria")}
        className="absolute inset-0 rounded-2xl active:bg-surface-high/40"
      />
      <div className="pointer-events-none relative flex items-center gap-4">
        {percent != null ? (
          // The bike reports a range; the percentage is derived from it, so the
          // range leads and the percentage follows as an estimate (critique F7).
          <div
            className={`flex flex-col ${BATTERY_TEXT_CLASS[tone]}`}
            data-testid="bike-status-battery"
          >
            {rangeKm != null ? (
              <>
                <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
                  {t("trip.dashboard.rangeLabel")}
                </span>
                <span className="flex items-center gap-1 text-3xl font-black tracking-tighter tabular-nums">
                  <BatteryIcon percent={percent} size={22} />
                  {learnedKm != null && "≈ "}
                  {fmt(rangeKm, 0)} <span className="text-lg">{t("trip.dashboard.km")}</span>
                </span>
                <span className="text-xs font-bold text-text-muted tabular-nums">
                  {t("trip.dashboard.batteryEstimated", { percent: fmt(percent, 0) })}
                </span>
              </>
            ) : (
              <span className="flex items-center gap-1 text-xl font-black tabular-nums">
                <BatteryIcon percent={percent} size={22} />
                {t("trip.dashboard.batteryEstimated", { percent: fmt(percent, 0) })}
              </span>
            )}
          </div>
        ) : (
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-high text-text-muted">
            {ble.status === "connecting" ? (
              <Loader2 size={20} className="animate-spin text-warning" aria-hidden />
            ) : (
              <BluetoothOff size={20} aria-hidden />
            )}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-text-muted">Super73</p>
          {connected && ble.bikeState ? (
            <p className="flex flex-wrap items-center gap-x-3 text-sm font-bold text-text">
              <span>{MODE_LABELS[ble.bikeState.mode]}</span>
              <span>
                {t("trip.dashboard.assistLabel")} {ble.bikeState.assist}
              </span>
              <span className="flex items-center gap-1 text-text-muted">
                {ble.bikeState.light ? (
                  <Sun size={14} className="text-warning" aria-hidden />
                ) : (
                  <SunDim size={14} aria-hidden />
                )}
                {ble.bikeState.light ? t("bikeCard.lightOn") : t("bikeCard.lightOff")}
              </span>
            </p>
          ) : (
            <p className="text-sm font-bold text-text">
              {ble.status === "connecting"
                ? t("super73.full.connecting")
                : t("super73.full.disconnected")}
            </p>
          )}
        </div>

        {!connected && ble.status !== "connecting" ? (
          <button
            type="button"
            onClick={ble.connect}
            className="pointer-events-auto relative min-h-11 shrink-0 rounded-xl bg-primary px-4 text-sm font-bold text-bg active:scale-95"
          >
            {t("super73.full.connect")}
          </button>
        ) : (
          <ChevronRight size={20} className="shrink-0 text-text-muted" aria-hidden />
        )}
      </div>
    </div>
  );
}
