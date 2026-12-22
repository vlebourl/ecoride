/**
 * Geometry of the needle gauges on the sideways-phone Super73 cockpit.
 *
 * Angles are in degrees, clockwise from 12 o'clock, so 0 points straight up
 * and a dial sweeping -135…135 is symmetric around the top.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Tick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
}

export interface Dial {
  cx: number;
  cy: number;
  min: number;
  max: number;
  /** Angle of `min`. */
  startDeg: number;
  /** Angle of `max`. */
  endDeg: number;
}

// `|| 0` turns -0 into 0, so SVG attributes never read "-0".
const round = (n: number) => Math.round(n * 10) / 10 || 0;

export function polar(cx: number, cy: number, r: number, deg: number): Point {
  const a = (deg * Math.PI) / 180;
  return { x: round(cx + r * Math.sin(a)), y: round(cy - r * Math.cos(a)) };
}

/** Needle angle for a value; values outside the scale stop at its ends. */
export function valueAngle(dial: Dial, value: number): number {
  const clamped = Math.min(Math.max(value, dial.min), dial.max);
  return (
    dial.startDeg + ((clamped - dial.min) / (dial.max - dial.min)) * (dial.endDeg - dial.startDeg)
  );
}

/** SVG path of the arc between two values of the dial, at radius r. */
export function arcPath(dial: Dial, r: number, from: number, to: number): string {
  const a0 = valueAngle(dial, from);
  const a1 = valueAngle(dial, to);
  const s = polar(dial.cx, dial.cy, r, a0);
  const e = polar(dial.cx, dial.cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M${s.x} ${s.y}A${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

/**
 * Tick marks every `step`, a major one every `majorEvery`. Major ticks run
 * from `outer` in to `majorInner`, minor ones to `minorInner`.
 */
export function dialTicks(
  dial: Dial,
  step: number,
  majorEvery: number,
  outer: number,
  majorInner: number,
  minorInner: number,
): Tick[] {
  const ticks: Tick[] = [];
  const count = Math.round((dial.max - dial.min) / step);
  const majorStride = Math.round(majorEvery / step);
  for (let i = 0; i <= count; i++) {
    const value = dial.min + i * step;
    const major = i % majorStride === 0;
    const deg = valueAngle(dial, value);
    const a = polar(dial.cx, dial.cy, outer, deg);
    const b = polar(dial.cx, dial.cy, major ? majorInner : minorInner, deg);
    ticks.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, major });
  }
  return ticks;
}

/** Speedometer of the sideways cockpit: 0–45 km/h over 270°. */
export const SPEED_DIAL: Dial = { cx: 190, cy: 190, min: 0, max: 45, startDeg: -135, endDeg: 135 };
/** Battery dial of the sideways cockpit: empty to full over 240°. */
export const BATTERY_DIAL: Dial = {
  cx: 120,
  cy: 112,
  min: 0,
  max: 100,
  startDeg: -120,
  endDeg: 120,
};

/** Average speed once the ride has lasted a minute; before that it is noise. */
export function averageSpeedKmh(distanceKm: number, elapsedSec: number): number | null {
  if (elapsedSec < 60) return null;
  return distanceKm / (elapsedSec / 3600);
}

/** EU pedelec assistance cut-off: the speedometer turns amber above it. */
export const EU_ASSIST_LIMIT_KMH = 25;

/** The speed limit drawn on the dial: EU bikes only, US bikes have none. */
export function assistLimitKmh(region: "eu" | "us" | undefined): number | null {
  return region === "eu" ? EU_ASSIST_LIMIT_KMH : null;
}

export interface AssistSegment {
  d: string;
  lit: boolean;
}

/**
 * The assistance ring inside the speedometer: four arc segments across the top
 * of the dial (-80°…80°), the first `level` of them lit. Level 0 lights none.
 */
export function assistSegments(cx: number, cy: number, r: number, level: number): AssistSegment[] {
  const span = 40;
  const gap = 3;
  return [0, 1, 2, 3].map((i) => {
    const a0 = -80 + i * span + gap;
    const a1 = -80 + (i + 1) * span - gap;
    const s = polar(cx, cy, r, a0);
    const e = polar(cx, cy, r, a1);
    return { d: `M${s.x} ${s.y}A${r} ${r} 0 0 1 ${e.x} ${e.y}`, lit: i < level };
  });
}

/** Drums of the rolling odometer: five for the kilometres, one for the 100 m. */
export const ODOMETER_DRUMS = 6;

/**
 * The digit on each odometer drum, most significant first, last drum the
 * tenths. Leading zeros stay, like a mechanical counter, and past 99 999.9 km
 * the counter wraps the way one would.
 */
export function odometerDigits(km: number, drums = ODOMETER_DRUMS): number[] {
  const tenths = Math.max(0, Math.round(km * 10)) % 10 ** drums;
  return Array.from({ length: drums }, (_, i) => Math.floor(tenths / 10 ** (drums - 1 - i)) % 10);
}

/** Drums of the trip counter on the cockpit without the bike: up to 999.9 km. */
export const TRIP_DRUMS = 4;
