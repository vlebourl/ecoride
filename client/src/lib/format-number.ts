/**
 * Locale-aware number formatting for everything the rider reads: comma decimals
 * and narrow no-break thousands separators in French ("1 312,4"), the English
 * convention otherwise. `toFixed` printed "312.4" and "28000" in a French UI
 * (critique F2).
 *
 * The locale is set by I18nProvider, so plain functions and components read the
 * same one without each calling a hook.
 */
export type NumberLocale = "fr" | "en";

let current: NumberLocale = "fr";
const cache = new Map<string, Intl.NumberFormat>();

const TAG: Record<NumberLocale, string> = { fr: "fr-FR", en: "en-GB" };

export function setNumberLocale(locale: NumberLocale): void {
  current = locale;
}

function formatter(key: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const id = `${current}|${key}`;
  let f = cache.get(id);
  if (!f) {
    f = new Intl.NumberFormat(TAG[current], options);
    cache.set(id, f);
  }
  return f;
}

/** A number with exactly `digits` decimals, e.g. fmt(312.44, 1) → "312,4". */
export function fmt(value: number, digits = 0): string {
  const n = Number.isFinite(value) ? value : 0;
  return formatter(`n${digits}`, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

/** Euros, e.g. fmtMoney(38.5) → "38,50 €" (fr) or "€38.50" (en). */
export function fmtMoney(value: number, digits = 2): string {
  const n = Number.isFinite(value) ? value : 0;
  return formatter(`eur${digits}`, {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}
