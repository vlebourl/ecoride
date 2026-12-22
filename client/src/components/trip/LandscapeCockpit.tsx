import { Pause } from "lucide-react";
import { HeadlightIndicator } from "./HeadlightIndicator";
import { RollingOdometer } from "./RollingOdometer";
import { Super73ModeButton } from "@/components/Super73ModeButton";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { BATTERY_FILL_CLASS, batteryTone } from "@/lib/battery-tone";
import {
  arcPath,
  assistSegments,
  averageSpeedKmh,
  BATTERY_DIAL,
  dialTicks,
  polar,
  SPEED_DIAL,
  valueAngle,
} from "@/lib/cockpit-gauge";
import type { TrackingBikeReading } from "@/hooks/useRideBikeReading";

/**
 * Sideways phone, ride in progress, Super73 connected: the map gives way to a
 * motorcycle-style cockpit (Vincent's pick: « Compteur moto », version B,
 * « compteur au centre »).
 *
 * - Centre: one big needle speedometer. The assistance level is the ring of
 *   four segments inside it. Under the speed, the bike's total distance on a
 *   rolling odometer (Vincent's ask); without an odometer reading the mode
 *   takes that place. The mode also shows on the mode button.
 * - Left: the battery dial (needle, range, estimated charge) and the trip figures.
 * - Right: the ride controls. The headlight is set once per ride, so it is a
 *   small button; the flash and the mode switch are hit blind with winter
 *   gloves, so they take the room.
 *
 * Every figure comes from the bike or the phone; nothing is invented.
 */
export interface LandscapeCockpitProps {
  className?: string;
  isPaused: boolean;
  speedKmh: number | null;
  speedSource: "bike" | "gps" | null;
  distance: number;
  elapsed: number;
  co2Saved: number;
  formatTime: (s: number) => string;
  assistLevel: number | null;
  classeLevel: number | null;
  modeLabel: string | null;
  modeFillClass: string | null;
  /** EU bikes: the speed above which the dial turns amber (25 km/h). */
  limitKmh: number | null;
  bike: TrackingBikeReading | null;
  odometerKm: number | null;
  gpsAccuracy: number | null;
  onInterrupt: () => void;
}

const NEEDLE = "#ff8a1f";
const CARD = "rounded-xl border border-surface-highest bg-surface-low/80";
/** The mode colours of MODE_FILL_CLASS, as SVG text fills (literal for Tailwind). */
const MODE_TEXT_FILL: Record<string, string> = {
  "bg-primary": "fill-primary-light",
  "bg-text": "fill-text",
  "bg-warning": "fill-warning",
};

export function LandscapeCockpit(props: LandscapeCockpitProps) {
  const t = useT();
  const clock = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <section
      aria-label={t("trip.cockpit.aria")}
      data-testid="landscape-cockpit"
      className={`${props.className ?? ""} min-h-0 gap-2 p-2`}
    >
      <div className="flex w-56 shrink-0 flex-col gap-1.5">
        <div className="flex items-center justify-between px-1 text-xs font-bold text-text-muted">
          <span className="text-lg font-black tabular-nums text-text">{clock}</span>
          {props.gpsAccuracy != null && (
            <span className="tabular-nums" data-testid="cockpit-gps">
              {t("trip.cockpit.gpsAccuracy", { m: fmt(props.gpsAccuracy, 0) })}
            </span>
          )}
        </div>
        {props.bike && <BatteryDial bike={props.bike} />}
        <TripFigures {...props} />
      </div>

      <Speedometer {...props} />

      <div className="flex min-w-0 flex-1 flex-col gap-2" data-testid="cockpit-controls">
        <HeadlightIndicator variant="cockpit" />
        <div className="flex min-h-0 flex-[1.4]">
          <Super73ModeButton enabled compact large />
        </div>
        <button
          type="button"
          onClick={props.onInterrupt}
          aria-label={
            props.isPaused
              ? t("trip.controls.openInterruptMenuAria")
              : t("trip.controls.interruptAria")
          }
          className={`flex min-h-0 flex-1 items-center justify-center gap-2 rounded-2xl active:scale-95 ${
            props.isPaused ? "bg-warning/20 text-warning" : "bg-danger-fill text-text"
          }`}
        >
          <Pause size={26} fill="currentColor" aria-hidden />
          <span
            aria-hidden
            className="whitespace-nowrap text-xs font-black uppercase tracking-wider"
          >
            {props.isPaused ? t("trip.controls.interrupted") : t("trip.controls.interrupt")}
          </span>
        </button>
      </div>
    </section>
  );
}

function speedometerAria(
  t: ReturnType<typeof useT>,
  speedText: string,
  { modeLabel, classeLevel, assistLevel }: LandscapeCockpitProps,
): string {
  return [
    t("trip.cockpit.speedAria", { speed: speedText }),
    modeLabel && classeLevel != null
      ? t("trip.dashboard.modeAria", { mode: modeLabel, n: classeLevel })
      : null,
    assistLevel != null ? `${t("trip.dashboard.assistLabel")} ${assistLevel}/4` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

function modeLine(
  t: ReturnType<typeof useT>,
  { modeLabel, classeLevel, assistLevel }: LandscapeCockpitProps,
): { mode: string | null; assist: string | null } {
  const mode =
    modeLabel ?? (classeLevel != null ? t("trip.dashboard.classeValue", { n: classeLevel }) : null);
  const assist = assistLevel != null ? t("trip.cockpit.assistShort", { n: assistLevel }) : null;
  return { mode, assist };
}

function Speedometer(props: LandscapeCockpitProps) {
  const { speedKmh, isPaused, speedSource, limitKmh, assistLevel, modeFillClass } = props;
  const t = useT();
  const d = SPEED_DIAL;
  const ticks = dialTicks(d, 1, 5, 182, 156, 168);
  const labels = Array.from({ length: 10 }, (_, i) => i * 5).map((v) => ({
    v,
    ...polar(d.cx, d.cy, 136, valueAngle(d, v)),
  }));
  const deg = valueAngle(d, speedKmh ?? 0);
  const speedText = speedKmh != null ? fmt(speedKmh, 1) : "—";
  const unit =
    speedSource === "gps"
      ? `${t("trip.dashboard.speedUnit")} · ${t("trip.dashboard.speedSourceGps")}`
      : t("trip.dashboard.speedUnit");
  const line = modeLine(t, props);
  const modeFill = (modeFillClass && MODE_TEXT_FILL[modeFillClass]) ?? "fill-[#60A5FA]";

  return (
    <svg
      viewBox="0 0 380 380"
      className="aspect-square h-full max-w-[48%] shrink-0"
      role="img"
      aria-label={speedometerAria(t, speedText, props)}
      data-testid="cockpit-speedometer"
      data-needle-deg={Math.round(deg)}
    >
      <circle
        cx={d.cx}
        cy={d.cy}
        r={188}
        className="fill-surface stroke-surface-highest"
        strokeWidth={2}
      />
      {limitKmh != null && (
        <path
          d={arcPath(d, 184, limitKmh, d.max)}
          fill="none"
          className="stroke-warning"
          strokeWidth={9}
          strokeOpacity={0.85}
          data-testid="cockpit-limit-zone"
        />
      )}
      {ticks.map((k, i) => (
        <line
          key={i}
          x1={k.x1}
          y1={k.y1}
          x2={k.x2}
          y2={k.y2}
          className="stroke-text"
          strokeWidth={k.major ? 4 : 1.5}
          strokeLinecap="round"
        />
      ))}
      {labels.map((l) => (
        <text
          key={l.v}
          x={l.x}
          y={l.y}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-text-muted text-[21px] font-bold"
        >
          {l.v}
        </text>
      ))}
      {assistLevel != null && (
        <g data-testid="cockpit-assist" data-level={assistLevel}>
          {assistSegments(d.cx, d.cy, 100, assistLevel).map((seg, i) => (
            <path
              key={i}
              d={seg.d}
              fill="none"
              strokeWidth={12}
              className={seg.lit ? "stroke-primary" : "stroke-surface-highest"}
            />
          ))}
        </g>
      )}
      <g
        style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${d.cx}px ${d.cy}px` }}
        className="transition-transform duration-300 ease-out motion-reduce:transition-none"
      >
        <line
          x1={d.cx}
          y1={d.cy + 28}
          x2={d.cx}
          y2={d.cy - 158}
          stroke={NEEDLE}
          strokeWidth={6}
          strokeLinecap="round"
        />
      </g>
      <circle cx={d.cx} cy={d.cy} r={16} className="fill-bg" stroke={NEEDLE} strokeWidth={4} />
      <text
        x={d.cx}
        y={d.cy + 86}
        textAnchor="middle"
        className={`text-[72px] font-black tabular-nums ${isPaused ? "fill-text-dim" : "fill-text"}`}
      >
        {speedText}
      </text>
      <text
        x={d.cx}
        y={d.cy + 112}
        textAnchor="middle"
        className={`text-[14px] font-bold uppercase tracking-widest ${
          isPaused || speedSource === "gps" ? "fill-warning" : "fill-text-muted"
        }`}
        data-testid="cockpit-speed-unit"
      >
        {isPaused ? t("trip.dashboard.pausedUnit") : unit}
      </text>
      {props.odometerKm != null ? (
        <RollingOdometer km={props.odometerKm} cx={d.cx} y={d.cy + 118} />
      ) : (
        (line.mode || line.assist) && (
          <g data-testid="cockpit-mode">
            <rect
              x={d.cx - 110}
              y={d.cy + 126}
              width={220}
              height={32}
              rx={16}
              className="fill-surface-high"
            />
            <text
              x={d.cx}
              y={d.cy + 148}
              textAnchor="middle"
              className="fill-text text-[16px] font-black"
            >
              {line.mode && <tspan className={modeFill}>{line.mode}</tspan>}
              {line.mode && line.assist && " · "}
              {line.assist}
            </text>
          </g>
        )
      )}
    </svg>
  );
}

function batterySub(t: ReturnType<typeof useT>, bike: TrackingBikeReading, percent: string) {
  if (bike.stale) return t("trip.dashboard.batteryStale");
  if (bike.rangeKm != null) return t("trip.dashboard.batteryEstimated", { percent });
  return t("trip.dashboard.battery");
}

function BatteryDial({ bike }: { bike: TrackingBikeReading }) {
  const t = useT();
  const d = BATTERY_DIAL;
  const tone = batteryTone(bike.batteryPercent);
  const valueClass = bike.stale ? "fill-text-muted" : BATTERY_FILL_CLASS[tone];
  const majors = dialTicks(d, 25, 25, 104, 84, 84);
  const deg = valueAngle(d, bike.batteryPercent);
  const empty = polar(d.cx, d.cy, 114, d.startDeg);
  const full = polar(d.cx, d.cy, 114, d.endDeg);
  const percent = fmt(bike.batteryPercent, 0);
  const lead =
    bike.rangeKm != null
      ? `${bike.rangeLearned ? "≈" : ""}${fmt(bike.rangeKm, 0)} ${t("trip.dashboard.km")}`
      : `${percent} %`;

  return (
    <svg
      viewBox="0 0 240 192"
      className="min-h-0 w-full flex-1"
      role="img"
      aria-label={
        bike.rangeKm != null
          ? t("trip.dashboard.rangeAria", { km: fmt(bike.rangeKm, 0), percent })
          : `${t("trip.dashboard.battery")} ${percent} %`
      }
      data-testid="cockpit-battery"
      data-tone={tone}
      data-needle-deg={Math.round(deg)}
    >
      <path
        d={arcPath(d, 94, d.min, d.max)}
        fill="none"
        className="stroke-surface-highest"
        strokeWidth={14}
        strokeLinecap="round"
      />
      <path
        d={arcPath(d, 94, d.min, 15)}
        fill="none"
        className="stroke-danger"
        strokeWidth={14}
        strokeLinecap="round"
      />
      {majors.map((k, i) => (
        <line
          key={i}
          x1={k.x1}
          y1={k.y1}
          x2={k.x2}
          y2={k.y2}
          className="stroke-text"
          strokeWidth={3}
        />
      ))}
      <text
        x={empty.x}
        y={empty.y}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-text-muted text-[16px] font-black"
      >
        E
      </text>
      <text
        x={full.x}
        y={full.y}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-text-muted text-[16px] font-black"
      >
        F
      </text>
      <g
        style={{ transform: `rotate(${deg}deg)`, transformOrigin: `${d.cx}px ${d.cy}px` }}
        className="transition-transform duration-500 ease-out motion-reduce:transition-none"
      >
        <line
          x1={d.cx}
          y1={d.cy}
          x2={d.cx}
          y2={d.cy - 80}
          stroke={NEEDLE}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>
      <circle cx={d.cx} cy={d.cy} r={10} className="fill-bg" stroke={NEEDLE} strokeWidth={3} />
      <text
        x={d.cx}
        y={d.cy + 48}
        textAnchor="middle"
        className={`text-[34px] font-black tabular-nums ${valueClass}`}
      >
        {lead}
      </text>
      <text
        x={d.cx}
        y={d.cy + 67}
        textAnchor="middle"
        className="fill-text-muted text-[12px] font-bold uppercase tracking-wider"
      >
        {batterySub(t, bike, percent)}
      </text>
    </svg>
  );
}

function TripFigures({ distance, elapsed, co2Saved, formatTime }: LandscapeCockpitProps) {
  const t = useT();
  const average = averageSpeedKmh(distance, elapsed);
  const figures = [
    {
      id: "distance",
      value: fmt(distance, 1),
      unit: t("trip.dashboard.km"),
      label: t("trip.cockpit.trip"),
    },
    { id: "time", value: formatTime(elapsed), unit: "", label: t("trip.cockpit.duration") },
    {
      id: "average",
      value: average != null ? fmt(average, 1) : "—",
      unit: t("trip.dashboard.speedUnit"),
      label: t("trip.cockpit.average"),
    },
    { id: "co2", value: fmt(co2Saved, 1), unit: "kg", label: t("trip.cockpit.co2") },
  ];
  return (
    <dl className="grid shrink-0 grid-cols-2 gap-1.5" data-testid="cockpit-figures">
      {figures.map((f) => (
        <div key={f.id} className={`${CARD} px-2 py-1`} data-testid={`cockpit-figure-${f.id}`}>
          <dt className="text-[11px] font-bold text-text-muted">{f.label}</dt>
          <dd className="whitespace-nowrap text-lg font-black leading-tight tabular-nums text-text">
            {f.value}
            {f.unit && <span className="text-xs font-bold text-text-muted"> {f.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
