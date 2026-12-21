interface LevelStackProps {
  /** Active level, 0–4. Values outside the range are clamped. */
  level: number;
  /** Tailwind background class applied to filled cells (e.g. "bg-primary"). */
  activeColor: string;
  /** Short uppercase label shown above the stack. */
  label: string;
  /** Accessible description of the whole stack. */
  ariaLabel: string;
  /** "lg" for the bike-connected ride view: glanceable from the handlebar. */
  size?: "md" | "lg";
}

const CELLS = [4, 3, 2, 1] as const;

export function LevelStack({ level, activeColor, label, ariaLabel, size = "md" }: LevelStackProps) {
  const cell =
    size === "lg" ? "h-9 w-11 text-sm land:h-5 land:w-9 land:text-xs" : "h-7 w-9 text-xs land:h-5";
  const clamped = Math.min(Math.max(level, 0), 4);
  return (
    <div className="flex flex-col items-center gap-1.5" role="img" aria-label={ariaLabel}>
      <span className="text-[11px] font-bold uppercase tracking-widest text-text-muted">
        {label}
      </span>
      <div className="flex flex-col gap-1">
        {CELLS.map((n) => {
          const filled = clamped >= n;
          return (
            <div
              key={n}
              data-filled={filled}
              aria-hidden
              className={`flex ${cell} items-center justify-center rounded-md font-bold ${
                filled ? `${activeColor} text-bg` : "bg-surface-low/80 text-text-muted"
              }`}
            >
              {n}
            </div>
          );
        })}
      </div>
    </div>
  );
}
