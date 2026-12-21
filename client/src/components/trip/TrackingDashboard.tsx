import { useT } from "@/i18n/provider";
import { LevelStack } from "./LevelStack";
import { BatteryIcon } from "./BatteryIndicator";
import { BATTERY_TEXT_CLASS, batteryTone } from "@/lib/battery-tone";

import type { TrackingBikeReading } from "@/hooks/useRideBikeReading";
import { fmt } from "@/lib/format-number";

export interface TrackingDashboardProps {
  isPaused: boolean;
  speedKmh: number | null;
  distance: number;
  co2Saved: number;
  elapsed: number;
  formatTime: (s: number) => string;
  /** Pedal-assist level 0–4 (green gauge). Null/undefined hides the left gauge. */
  assistLevel?: number | null;
  /** Drive-class level 1–4 (blue gauge). Null/undefined hides the right gauge. */
  classeLevel?: number | null;
  /** Current bike mode name (EPAC, Off-Road…), the right gauge's big figure. */
  modeLabel?: string | null;
  /** The mode's colour (see MODE_FILL_CLASS), the right gauge's accent strip. */
  modeFillClass?: string | null;
  /**
   * Battery reading of a Super73 used on this trip. When set, the battery tile
   * replaces the live CO₂ tile: range is what a rider checks mid-ride, CO₂ is a
   * figure for the end of the trip.
   */
  bike?: TrackingBikeReading | null;
  /** Where the speed comes from, shown only when a bike is in play. */
  speedSource?: "bike" | "gps" | null;
}

const TILE = "rounded-xl bg-surface-low/80 p-3 text-center backdrop-blur-2xl land:p-2";
const TILE_VALUE = "block text-2xl font-extrabold tracking-tighter";
const TILE_LABEL = "text-xs font-bold uppercase text-text-muted";

export function TrackingDashboard({
  isPaused,
  speedKmh,
  distance,
  co2Saved,
  elapsed,
  formatTime,
  assistLevel,
  classeLevel,
  modeLabel,
  modeFillClass,
  bike,
  speedSource,
}: TrackingDashboardProps) {
  const t = useT();

  return (
    <>
      {/* Speed hero centered between edge-pinned gauges. A 3-column grid keeps the
          speed centered even when only one gauge is present (e.g. US mode shows no
          classe): the empty slot still holds its column. */}
      <div
        className="grid grid-cols-3 items-center px-4 pt-2 pb-6 land:min-h-0 land:flex-1 land:pt-1 land:pb-2"
        data-testid="tracking-hero"
      >
        <div className="justify-self-start" data-testid="hero-gauge-left">
          {assistLevel != null && (
            <LevelStack
              level={assistLevel}
              activeColor="bg-primary"
              label={t("trip.dashboard.assistLabel")}
              ariaLabel={`${t("trip.dashboard.assistLabel")} ${assistLevel}/4`}
              size={bike ? "lg" : "md"}
            />
          )}
        </div>

        <div className="flex flex-col items-center justify-self-center">
          {/* Paused: the last speed stays, dimmed, with one pill. The old
              "PAUSÉ" headline over an "EN PAUSE" unit said it twice (F15). */}
          <span
            className={`font-black leading-none tracking-tighter tabular-nums ${
              bike ? "text-8xl" : "text-7xl land:text-6xl"
            } ${isPaused ? "text-text-dim" : "text-text"}`}
          >
            {speedKmh != null ? fmt(speedKmh, 0) : "—"}
          </span>
          <span className="text-sm font-bold uppercase tracking-widest text-text-muted">
            {t("trip.dashboard.speedUnit")}
          </span>
          {isPaused && (
            <span
              role="status"
              aria-label={t("trip.dashboard.pausedAria")}
              data-testid="paused-pill"
              className="mt-1 rounded-full bg-warning/20 px-3 py-1 text-xs font-black uppercase tracking-widest text-warning"
            >
              {t("trip.dashboard.pausedUnit")}
            </span>
          )}
          {speedSource && !isPaused && (
            <span
              data-testid="speed-source"
              data-source={speedSource}
              className={`mt-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                speedSource === "bike"
                  ? "bg-primary/15 text-primary-light"
                  : "bg-warning/15 text-warning"
              }`}
            >
              {speedSource === "bike"
                ? t("trip.dashboard.speedSourceBike")
                : t("trip.dashboard.speedSourceGps")}
            </span>
          )}
        </div>

        <div className="justify-self-end" data-testid="hero-gauge-right">
          {classeLevel != null && (
            <ModeGauge
              level={classeLevel}
              modeLabel={modeLabel ?? null}
              fillClass={modeFillClass ?? "bg-[#60A5FA]"}
              large={!!bike}
            />
          )}
        </div>
      </div>

      {/* Bike connected: battery / distance / time. Otherwise distance / CO₂ / time. */}
      <div className="grid grid-cols-3 gap-3 px-6 pb-4 land:pb-2" data-testid="tracking-tiles">
        {bike ? (
          <BatteryTile bike={bike} />
        ) : (
          <div className={TILE}>
            <span className={`${TILE_VALUE} text-text tabular-nums`}>{fmt(distance, 1)}</span>
            <span className={TILE_LABEL}>{t("trip.dashboard.km")}</span>
          </div>
        )}
        {bike ? (
          <div className={TILE}>
            <span className={`${TILE_VALUE} text-text tabular-nums`}>{fmt(distance, 1)}</span>
            <span className={TILE_LABEL}>{t("trip.dashboard.km")}</span>
          </div>
        ) : (
          <div className={TILE}>
            <span className={`${TILE_VALUE} text-primary-light tabular-nums`}>
              {fmt(co2Saved, 1)}
            </span>
            <span className={TILE_LABEL}>{t("trip.dashboard.co2Unit")}</span>
          </div>
        )}
        <div className={TILE}>
          <span className={`${TILE_VALUE} text-text tabular-nums`}>{formatTime(elapsed)}</span>
          <span className={TILE_LABEL}>{t("trip.dashboard.time")}</span>
        </div>
      </div>
    </>
  );
}

/**
 * The drive class, as the mode it belongs to. It used to be a second numeral
 * gauge, the same shape as assistance, so the dashboard read "4 … 4" with
 * nothing saying which 4 was which (critique F5). Now: the mode's name large,
 * "Classe N" small, in a framed tile with the mode's colour strip, so it cannot
 * be mistaken for the assistance meter.
 */
function ModeGauge({
  level,
  modeLabel,
  fillClass,
  large,
}: {
  level: number;
  modeLabel: string | null;
  fillClass: string;
  large: boolean;
}) {
  const t = useT();
  const classe = t("trip.dashboard.classeValue", { n: level });
  const name = modeLabel ?? classe;
  return (
    <div
      role="img"
      aria-label={modeLabel ? t("trip.dashboard.modeAria", { mode: modeLabel, n: level }) : classe}
      data-testid="mode-gauge"
      className="flex min-w-24 flex-col items-center overflow-hidden rounded-2xl border border-surface-highest bg-surface-low/80"
    >
      <span aria-hidden className={`h-1.5 w-full ${fillClass}`} data-testid="mode-gauge-strip" />
      <span
        aria-hidden
        className={`whitespace-nowrap px-2.5 pt-1.5 font-black leading-tight tracking-tight text-text ${
          large ? "text-xl" : "text-lg"
        }`}
      >
        {name}
      </span>
      {modeLabel && (
        <span
          aria-hidden
          className="px-3 pb-1.5 text-xs font-bold uppercase tracking-widest text-text-muted"
        >
          {classe}
        </span>
      )}
    </div>
  );
}

/**
 * The bike reports a remaining range; its percentage is that range over the
 * bike's maximum. So the range is the tile's figure and the percentage sits
 * under it, marked "estimé" (critique F7).
 */
function BatteryTile({ bike }: { bike: TrackingBikeReading }) {
  const t = useT();
  const tone = batteryTone(bike.batteryPercent);
  const valueClass = bike.stale ? "text-text-muted" : BATTERY_TEXT_CLASS[tone];
  const percent = fmt(bike.batteryPercent, 0);
  const lead =
    bike.rangeKm != null ? (
      <>
        {bike.rangeLearned && "≈"}
        {fmt(bike.rangeKm, 0)} <span className="text-base">{t("trip.dashboard.km")}</span>
      </>
    ) : (
      `${percent}%`
    );
  let sub: string;
  if (bike.stale) sub = t("trip.dashboard.batteryStale");
  else if (bike.rangeKm != null) sub = t("trip.dashboard.batteryEstimated", { percent });
  else sub = t("trip.dashboard.battery");
  return (
    <div
      className={`${TILE} ${tone === "critical" && !bike.stale ? "ring-2 ring-danger/60" : ""}`}
      data-testid="battery-tile"
      data-tone={tone}
      data-stale={bike.stale}
      aria-label={
        bike.rangeKm != null
          ? t("trip.dashboard.rangeAria", { km: fmt(bike.rangeKm, 0), percent })
          : undefined
      }
      role={bike.rangeKm != null ? "img" : undefined}
    >
      <span
        className={`flex items-baseline justify-center gap-1 text-2xl font-extrabold tracking-tighter tabular-nums ${valueClass}`}
      >
        <span className="self-center">
          <BatteryIcon percent={bike.batteryPercent} size={18} />
        </span>
        {lead}
      </span>
      <span className={`${TILE_LABEL} block`}>{sub}</span>
    </div>
  );
}
