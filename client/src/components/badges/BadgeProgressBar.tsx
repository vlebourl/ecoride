import { useT } from "@/i18n/provider";

interface BadgeProgressBarProps {
  /** 0..1 */
  ratio: number;
  /** Badge name, for the progressbar's accessible name. */
  label: string;
  /** Hide from assistive tech when a text value next to it already says the same. */
  decorative?: boolean;
  className?: string;
}

export function BadgeProgressBar({
  ratio,
  label,
  decorative = false,
  className = "",
}: BadgeProgressBarProps) {
  const t = useT();
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  const a11y = decorative
    ? { "aria-hidden": true as const }
    : {
        role: "progressbar",
        "aria-valuenow": pct,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-label": t("badges.progressAria", { badge: label }),
      };

  return (
    <div {...a11y} className={`h-1.5 overflow-hidden rounded-full bg-surface-highest ${className}`}>
      <div
        className="h-full rounded-full bg-primary"
        style={{ width: `${Math.max(pct, pct > 0 ? 4 : 0)}%` }}
      />
    </div>
  );
}
