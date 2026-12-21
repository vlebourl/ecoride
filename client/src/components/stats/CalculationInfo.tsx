import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, X } from "lucide-react";
import { CO2_KG_PER_LITER } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { DEFAULT_CONSUMPTION_L100 } from "@/lib/savings-explainer";

interface CalculationInfoProps {
  /** The rider's comparison car, L/100 km. null/undefined → the server default applies. */
  consumptionL100?: number | null;
}

/**
 * « Comment c'est calculé ? » link and the sheet it opens (critique F50). The
 * copy mirrors server/src/lib/calculations.ts and the trip creation route.
 */
export function CalculationInfo({ consumptionL100 }: CalculationInfoProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const hasCar = typeof consumptionL100 === "number" && consumptionL100 > 0;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-primary-light underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Info size={16} aria-hidden="true" />
        {t("stats.calc.link")}
      </button>
      {open &&
        createPortal(
          <div
            data-no-swipe
            className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 land:items-center"
            onClick={close}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="calc-info-title"
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface-container p-6 pb-10 land:rounded-2xl land:pb-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <h2 id="calc-info-title" className="text-lg font-bold">
                  {t("stats.calc.title")}
                </h2>
                <button
                  type="button"
                  onClick={close}
                  autoFocus
                  aria-label={t("stats.calc.close")}
                  className="rounded-lg p-2 text-text-muted focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X size={20} />
                </button>
              </div>
              <p className="mb-4 text-sm text-text-muted">{t("stats.calc.intro")}</p>
              <dl className="space-y-3">
                <div className="rounded-lg bg-surface-high p-4">
                  <dt className="text-sm font-bold text-text">{t("stats.calc.fuel.title")}</dt>
                  <dd className="mt-1 space-y-1 text-sm text-text-muted">
                    <p>{t("stats.calc.fuel.body")}</p>
                    <p>
                      {hasCar
                        ? t("stats.calc.fuel.yours", { value: fmt(consumptionL100 ?? 0, 1) })
                        : t("stats.calc.fuel.default", {
                            value: fmt(DEFAULT_CONSUMPTION_L100, 0),
                          })}
                    </p>
                  </dd>
                </div>
                <div className="rounded-lg bg-surface-high p-4">
                  <dt className="text-sm font-bold text-text">{t("stats.calc.co2.title")}</dt>
                  <dd className="mt-1 text-sm text-text-muted">
                    {t("stats.calc.co2.body", { factor: fmt(CO2_KG_PER_LITER, 2) })}
                  </dd>
                </div>
                <div className="rounded-lg bg-surface-high p-4">
                  <dt className="text-sm font-bold text-text">{t("stats.calc.money.title")}</dt>
                  <dd className="mt-1 text-sm text-text-muted">{t("stats.calc.money.body")}</dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-text-muted">{t("stats.calc.fixed")}</p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
