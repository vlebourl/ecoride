import type { ReactNode } from "react";

interface StatTileProps {
  /** What the figure is ("Distance", "CO₂ évité"…). */
  label: string;
  /** Already formatted with fmt / fmtMoney. */
  value: string;
  /** Unit shown after the value ("km", "kg"). Omit for money: fmtMoney carries "€". */
  unit?: string;
  icon?: ReactNode;
  /** "hero" for the one figure a page leads with. */
  size?: "hero" | "default" | "compact";
  className?: string;
  testId?: string;
}

const VALUE_CLASS: Record<NonNullable<StatTileProps["size"]>, string> = {
  hero: "text-5xl land:text-4xl",
  default: "text-3xl land:text-2xl",
  compact: "text-xl",
};

/**
 * The one summary-figure tile shared by Accueil and Stats (critique F26): a
 * page-level card, label on top, value and unit on one baseline.
 */
export function StatTile({
  label,
  value,
  unit,
  icon,
  size = "default",
  className = "",
  testId,
}: StatTileProps) {
  return (
    <div
      data-testid={testId}
      className={`flex min-w-0 flex-col justify-between gap-2 rounded-xl bg-surface-low ${
        size === "compact" ? "p-3" : "p-5"
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="truncate text-xs font-bold uppercase tracking-wider text-text-muted">
          {label}
        </span>
        {icon}
      </div>
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-1">
        <span className={`font-bold tracking-tight text-text tabular-nums ${VALUE_CLASS[size]}`}>
          {value}
        </span>
        {unit ? <span className="text-sm font-bold text-text-muted">{unit}</span> : null}
      </p>
    </div>
  );
}
