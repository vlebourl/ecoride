import { useEffect, useState } from "react";
import { Play, Square, X } from "lucide-react";
import { useT } from "@/i18n/provider";

/** Delay before the sheet's buttons accept taps. */
const INTERRUPT_MENU_ARM_MS = 400;

export interface InterruptMenuProps {
  onResume: () => void;
  onStop: () => void;
  onAbandon: () => void;
  onClose: () => void;
  canStop: boolean;
}

export function InterruptMenu({
  onResume,
  onStop,
  onAbandon,
  onClose,
  canStop,
}: InterruptMenuProps) {
  const t = useT();
  // Taps are ignored for a moment after the sheet opens, so the tap that opened
  // it (or a double tap under vibration) cannot also pick an action.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setArmed(true), INTERRUPT_MENU_ARM_MS);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50 px-6 pb-6" data-no-swipe>
      <div
        className="w-full rounded-3xl border border-surface-highest bg-surface p-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-label={t("trip.interrupt.dialogAria")}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-text-dim">
              {t("trip.interrupt.title")}
            </p>
            <p className="mt-1 text-sm text-text-muted">{t("trip.interrupt.subtitle")}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-text-muted active:scale-95"
            aria-label={t("trip.interrupt.closeAria")}
          >
            <X size={18} />
          </button>
        </div>

        {/* Top to bottom: least to most likely. The sheet opens right where the
            rider just pressed Interrompre, so a second tap from a bump lands on the
            bottom slot: that is Reprendre, never Abandonner (critique F10). */}
        <div className={`space-y-3 ${armed ? "" : "pointer-events-none"}`} data-armed={armed}>
          <button
            onClick={onAbandon}
            className="flex w-full items-center justify-center rounded-2xl bg-danger/10 py-4 text-base font-bold text-danger active:scale-95"
          >
            {t("trip.interrupt.abandon")}
          </button>
          <button
            onClick={onStop}
            disabled={!canStop}
            title={canStop ? undefined : t("trip.interrupt.tooShort")}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 py-4 text-base font-bold text-primary-light active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Square size={18} fill="currentColor" />
            {t("trip.interrupt.save")}
          </button>
          <button
            onClick={onResume}
            className="flex w-full items-center justify-center gap-3 rounded-2xl bg-primary py-4 text-base font-black uppercase tracking-widest text-bg active:scale-95"
          >
            <Play size={20} fill="currentColor" />
            {t("trip.interrupt.resume")}
          </button>
        </div>
      </div>
    </div>
  );
}
