import { useEffect, useId, useState } from "react";
import { useT } from "@/i18n/provider";
import { ODOMETER_DRUMS, odometerDigits } from "@/lib/cockpit-gauge";

/**
 * A distance as a mechanical odometer, drawn inside the speedometer SVG: drums
 * for the kilometres and an orange one for the 100 m. With the Super73 it is
 * the bike's total (six drums, the 100 m being exactly the step the bike
 * counts in); without it, the ride's distance (four drums). A drum that passes
 * 9 rolls on to 0 rather than back down through 8…1.
 */
const DRUM_W = 24;
const DRUM_H = 30;
const DRUM_GAP = 2;
/** Extra room before the tenths drum, where a decimal point would be. */
const POINT_GAP = 4;
const PAD = 4;
const UNIT_W = 28;
const odometerWidth = (drums: number) =>
  PAD * 2 + drums * DRUM_W + (drums - 1) * DRUM_GAP + POINT_GAP + UNIT_W;
const ODOMETER_HEIGHT = DRUM_H + PAD * 2;
/** How long a drum takes to turn; also when a 9→0 roll snaps back to the first 0. */
const ROLL_MS = 450;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

/** useId() output carries characters a url(#…) reference does not take. */
function useSvgId(): string {
  return `odo${useId().replace(/[^\w-]/g, "")}`;
}

function Drum({
  digit,
  x,
  y,
  tenths,
  shadeId,
}: {
  digit: number;
  x: number;
  y: number;
  tenths: boolean;
  shadeId: string;
}) {
  const clipId = useSvgId();
  // Position on the strip 0…9,0: index 10 is the 0 a 9 rolls on to.
  const [shown, setShown] = useState({ digit, pos: digit, rolling: false });
  if (shown.digit !== digit) {
    // Wrapped (9→0, or a smaller number after a reconnect): roll forward past
    // 9 to the trailing 0; the effect below then jumps, unseen, to the start.
    setShown({ digit, pos: digit > shown.digit ? digit : 10, rolling: true });
  }
  useEffect(() => {
    if (shown.pos !== 10) return;
    const id = setTimeout(() => setShown((s) => ({ ...s, pos: s.digit, rolling: false })), ROLL_MS);
    return () => clearTimeout(id);
  }, [shown.pos]);
  const { pos, rolling } = shown;

  return (
    <g>
      <clipPath id={clipId}>
        <rect x={x} y={y} width={DRUM_W} height={DRUM_H} rx={3} />
      </clipPath>
      <rect
        x={x}
        y={y}
        width={DRUM_W}
        height={DRUM_H}
        rx={3}
        className={tenths ? "fill-[#ff8a1f]" : "fill-bg"}
      />
      <g clipPath={`url(#${clipId})`}>
        <g
          style={{
            transform: `translateY(${-pos * DRUM_H}px)`,
            transitionDuration: rolling ? `${ROLL_MS}ms` : "0ms",
          }}
          className="transition-transform ease-out motion-reduce:transition-none"
        >
          {DIGITS.map((n, i) => (
            <text
              key={i}
              x={x + DRUM_W / 2}
              y={y + i * DRUM_H + DRUM_H / 2}
              textAnchor="middle"
              dominantBaseline="central"
              className={`text-[23px] font-black tabular-nums ${tenths ? "fill-bg" : "fill-text"}`}
            >
              {n}
            </text>
          ))}
        </g>
        <rect x={x} y={y} width={DRUM_W} height={DRUM_H} fill={`url(#${shadeId})`} />
      </g>
    </g>
  );
}

interface RollingOdometerProps {
  km: number;
  /** Centre of the counter. */
  cx: number;
  /** Top edge of the counter. */
  y: number;
  drums?: number;
  label: string;
  testId: string;
}

export function RollingOdometer({
  km,
  cx,
  y,
  drums = ODOMETER_DRUMS,
  label,
  testId,
}: RollingOdometerProps) {
  const t = useT();
  const width = odometerWidth(drums);
  const x = cx - width / 2;
  const shadeId = useSvgId();
  const digits = odometerDigits(km, drums);
  const drumX = (i: number) =>
    x + PAD + i * (DRUM_W + DRUM_GAP) + (i === drums - 1 ? POINT_GAP : 0);
  const unitX = drumX(drums - 1) + DRUM_W + UNIT_W / 2;

  return (
    <g role="img" aria-label={label} data-testid={testId} data-digits={digits.join("")}>
      <defs>
        {/* The drums curve away top and bottom. */}
        <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <stop offset="0.3" stopColor="#000" stopOpacity={0} />
          <stop offset="0.7" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.55} />
        </linearGradient>
      </defs>
      <rect
        x={x}
        y={y}
        width={width}
        height={ODOMETER_HEIGHT}
        rx={7}
        className="fill-surface-high stroke-surface-highest"
        strokeWidth={1.5}
      />
      {digits.map((digit, i) => (
        <Drum
          key={i}
          digit={digit}
          x={drumX(i)}
          y={y + PAD}
          tenths={i === drums - 1}
          shadeId={shadeId}
        />
      ))}
      <text
        x={unitX}
        y={y + ODOMETER_HEIGHT / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-text-muted text-[14px] font-bold"
        aria-hidden
      >
        {t("trip.dashboard.km")}
      </text>
    </g>
  );
}
