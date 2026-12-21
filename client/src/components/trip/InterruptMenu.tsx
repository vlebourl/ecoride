import { useEffect, useId, useRef, useState } from "react";
import { Play, Square, Trash2, X } from "lucide-react";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { MIN_SAVABLE_TRIP_KM, metresLeftToSave } from "@/lib/trip-thresholds";

/** Delay before the sheet's buttons accept taps. */
const INTERRUPT_MENU_ARM_MS = 400;

export interface InterruptMenuProps {
  onResume: () => void;
  onStop: () => void;
  onAbandon: () => void;
  /** Close without choosing (×, Escape, tap outside). The trip page resumes the ride. */
  onClose: () => void;
  canStop: boolean;
  /** Distance so far: when too short, the sheet says how far is left (F42). */
  distanceKm?: number;
}

export function InterruptMenu({
  onResume,
  onStop,
  onAbandon,
  onClose,
  canStop,
  distanceKm,
}: InterruptMenuProps) {
  const t = useT();
  const tooShortId = useId();
  const resumeRef = useRef<HTMLButtonElement>(null);
  // Abandon asks twice, in the sheet itself: the first tap turns the button into
  // a solid red "confirm" (critique F17, which replaced a browser confirm()).
  const [confirmingAbandon, setConfirmingAbandon] = useState(false);
  // Taps are ignored for a moment after the sheet opens, and again after the
  // abandon button turns into its confirm, so one bounce cannot do two steps.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), INTERRUPT_MENU_ARM_MS);
    return () => clearTimeout(id);
  }, [confirmingAbandon]);

  useEffect(() => {
    resumeRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-black/50 px-6 pb-6 land:justify-end land:pl-[calc(5rem+env(safe-area-inset-left,0px)+1.5rem)]"
      data-no-swipe
      data-testid="interrupt-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="w-full rounded-3xl border border-surface-highest bg-surface p-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] land:max-w-md"
        role="dialog"
        aria-modal="true"
        aria-label={t("trip.interrupt.dialogAria")}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-text-dim">
              {t("trip.interrupt.title")}
            </p>
            <p className="mt-1 text-sm text-text-muted">{t("trip.interrupt.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mt-1 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted active:scale-95 active:bg-surface-high"
            aria-label={t("trip.interrupt.closeAria")}
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        {/* Top to bottom: least to most likely. The sheet opens right where the
            rider just pressed Interrompre, so a second tap from a bump lands on the
            bottom slot: that is Reprendre, never Abandonner (critique F10). */}
        <div className={`space-y-3 ${armed ? "" : "pointer-events-none"}`} data-armed={armed}>
          {confirmingAbandon ? (
            <button
              type="button"
              onClick={onAbandon}
              className="flex w-full flex-col items-center justify-center rounded-2xl bg-danger-fill py-3 text-base font-black text-white active:scale-95"
            >
              <span className="flex items-center gap-2">
                <Trash2 size={18} aria-hidden />
                {t("trip.interrupt.abandonConfirm")}
              </span>
              <span className="text-xs font-semibold opacity-90">
                {t("trip.interrupt.abandonConfirmHint")}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setArmed(false);
                setConfirmingAbandon(true);
              }}
              className="flex w-full items-center justify-center rounded-2xl bg-danger/10 py-4 text-base font-bold text-danger active:scale-95"
            >
              {t("trip.interrupt.abandon")}
            </button>
          )}
          <button
            type="button"
            onClick={onStop}
            disabled={!canStop}
            aria-describedby={canStop ? undefined : tooShortId}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 py-4 text-base font-bold text-primary-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Square size={18} fill="currentColor" aria-hidden />
            {t("trip.interrupt.save")}
          </button>
          {!canStop && (
            <p id={tooShortId} className="-mt-1 text-center text-xs font-semibold text-text-muted">
              {distanceKm != null
                ? t("trip.interrupt.tooShortLeft", {
                    left: fmt(Math.max(metresLeftToSave(distanceKm), 1), 0),
                    min: fmt(MIN_SAVABLE_TRIP_KM * 1000, 0),
                  })
                : t("trip.interrupt.tooShort")}
            </p>
          )}
          <button
            ref={resumeRef}
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-primary py-4 text-base font-black uppercase tracking-widest text-bg active:scale-95"
          >
            <Play size={20} fill="currentColor" aria-hidden />
            {t("trip.interrupt.resume")}
          </button>
        </div>
      </div>
    </div>
  );
}
