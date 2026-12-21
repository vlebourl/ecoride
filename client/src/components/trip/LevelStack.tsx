interface LevelStackProps {
  /** Active level, 0–4. Values outside the range are clamped. */
  level: number;
  /** Tailwind background class applied to filled bars (e.g. "bg-primary"). */
  activeColor: string;
  /** Short uppercase label shown above the meter. */
  label: string;
  /** Accessible description of the whole meter. */
  ariaLabel: string;
  /** "lg" for the bike-connected ride view: glanceable from the handlebar. */
  size?: "md" | "lg";
}

const BARS = [4, 3, 2, 1] as const;

/**
 * A passive meter: the current level as a large numeral beside four thin bars.
 * The earlier stack of numbered, rounded cells read as four buttons (critique
 * F11); nothing here is tappable, so nothing here looks like a key.
 */
export function LevelStack({ level, activeColor, label, ariaLabel, size = "md" }: LevelStackProps) {
  const clamped = Math.min(Math.max(level, 0), 4);
  const numeral = size === "lg" ? "text-5xl land:text-4xl" : "text-4xl land:text-3xl";
  const bar = size === "lg" ? "h-2 w-5 land:h-1.5" : "h-1.5 w-4";
  return (
    <div className="flex flex-col items-center gap-1" role="img" aria-label={ariaLabel}>
      <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`font-black leading-none tracking-tighter text-text tabular-nums ${numeral}`}
        >
          {clamped}
        </span>
        <div className="flex flex-col gap-1" aria-hidden>
          {BARS.map((n) => {
            const filled = clamped >= n;
            return (
              <div
                key={n}
                data-filled={filled}
                className={`${bar} rounded-full ${filled ? activeColor : "bg-surface-highest"}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
