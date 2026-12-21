import { Leaf, Droplets, Euro, Route, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCountUp } from "@/hooks/useCountUp";
import { useCommunityStats } from "@/hooks/queries";
import { useT, type TranslateFn } from "@/i18n/provider";
import type { StatsPeriod } from "@ecoride/shared/api-contracts";
import { fmt } from "@/lib/format-number";

// CO₂ equivalence ratios (sources in comments)
// 1 round-trip Paris–NYC flight ≈ 1 760 kg CO₂ (ADEME/ICAO 2023)
const KG_PER_FLIGHT = 1760;
// 1 tree absorbs ≈ 25 kg CO₂/year (ONF estimate)
const KG_PER_TREE_YEAR = 25;

function formatCo2(kg: number): { value: string; unit: string } {
  if (kg >= 1000) {
    return { value: fmt(kg / 1000, 1), unit: "t" };
  }
  return { value: fmt(kg, 1), unit: "kg" };
}

function StatTile({
  icon: Icon,
  label,
  rawValue,
  displayValue,
  unit,
  testId,
  hero = false,
}: {
  icon: LucideIcon;
  label: string;
  rawValue: number;
  displayValue: (v: number) => string;
  unit?: string;
  testId: string;
  hero?: boolean;
}) {
  const animated = useCountUp(rawValue);
  return (
    <div
      data-testid={testId}
      className={`flex flex-col gap-1 rounded-lg bg-surface-high p-3 ${hero ? "col-span-2" : ""}`}
    >
      <span className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
        <Icon size={14} className="shrink-0 text-primary-light" strokeWidth={1.8} aria-hidden />
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={`font-black leading-none tracking-tight tabular-nums ${hero ? "text-2xl" : "text-lg"}`}
        >
          {displayValue(animated)}
        </span>
        {unit ? <span className="text-xs font-medium text-text-muted">{unit}</span> : null}
      </span>
    </div>
  );
}

/** « Soit 7 allers-retours Paris–New York en avion, ou ce qu'absorbent 500 arbres en un an. » (F51) */
function comparisonSentence(flights: number, trees: number, t: TranslateFn): string | null {
  const parts: string[] = [];
  if (flights > 0) {
    parts.push(
      flights === 1
        ? t("community.comparisons.flightsOne")
        : t("community.comparisons.flights", { count: fmt(flights, 0) }),
    );
  }
  if (trees > 0) {
    parts.push(
      trees === 1
        ? t("community.comparisons.treesOne")
        : t("community.comparisons.trees", { count: fmt(trees, 0) }),
    );
  }
  if (parts.length === 0) return null;
  if (parts.length === 1) return t("community.comparisons.one", { a: parts[0]! });
  return t("community.comparisons.both", { a: parts[0]!, b: parts[1]! });
}

interface Props {
  period: StatsPeriod;
}

export function CommunityImpactBanner({ period }: Props) {
  const t = useT();
  const { data, isPending } = useCommunityStats(period);

  if (isPending || !data) {
    return (
      <div
        className="grid grid-cols-2 gap-2 rounded-xl bg-surface-low p-4"
        data-testid="community-banner-skeleton"
        aria-busy="true"
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={`h-16 animate-pulse rounded-lg bg-surface-high ${i === 0 ? "col-span-2" : ""}`}
          />
        ))}
      </div>
    );
  }

  const { totalCo2SavedKg, totalFuelSavedL, totalMoneySavedEur, totalDistanceKm, activeUsers } =
    data;

  const co2 = formatCo2(totalCo2SavedKg);
  const flights = Math.round(totalCo2SavedKg / KG_PER_FLIGHT);
  const trees = Math.round(totalCo2SavedKg / KG_PER_TREE_YEAR);
  const sentence = totalCo2SavedKg > 0 ? comparisonSentence(flights, trees, t) : null;
  const whole = (v: number) => fmt(v, 0);

  return (
    <section className="rounded-xl bg-surface-low p-4">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-text-muted">
        {t("community.title")}
      </h2>

      <div className="grid grid-cols-2 gap-2" data-testid="community-banner">
        <StatTile
          hero
          icon={Leaf}
          label={t("community.co2")}
          rawValue={totalCo2SavedKg >= 1000 ? totalCo2SavedKg / 1000 : totalCo2SavedKg}
          displayValue={(v) => (totalCo2SavedKg >= 1000 ? fmt(v, 1) : whole(v))}
          unit={co2.unit}
          testId="community-banner-co2"
        />
        <StatTile
          icon={Droplets}
          label={t("community.fuel")}
          rawValue={totalFuelSavedL}
          displayValue={whole}
          unit={t("community.unit.liters")}
          testId="community-banner-fuel"
        />
        <StatTile
          icon={Euro}
          label={t("community.money")}
          rawValue={totalMoneySavedEur}
          displayValue={whole}
          unit={t("community.unit.euros")}
          testId="community-banner-money"
        />
        <StatTile
          icon={Route}
          label={t("community.distance")}
          rawValue={totalDistanceKm}
          displayValue={whole}
          unit={t("community.unit.km")}
          testId="community-banner-distance"
        />
        <StatTile
          icon={Users}
          label={t("community.activeUsers")}
          rawValue={activeUsers}
          displayValue={whole}
          testId="community-banner-users"
        />
      </div>

      {sentence && (
        <p
          className="mt-3 text-xs leading-relaxed text-pretty text-text-muted"
          data-testid="community-banner-comparisons"
        >
          {sentence}
        </p>
      )}
    </section>
  );
}
