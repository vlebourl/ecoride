import { useEffect, useId, useRef } from "react";
import { TriangleAlert } from "lucide-react";
import { useT } from "@/i18n/provider";

interface OffRoadConfirmProps {
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Inline warning shown before anything switches the bike to Off-Road from Mon
 * vélo (critique F8): Off-Road is not road-legal, so it takes a second,
 * deliberate tap. Focus lands on the safe action; Escape cancels.
 */
export function OffRoadConfirm({ confirmLabel, onConfirm, onCancel }: OffRoadConfirmProps) {
  const t = useT();
  const titleId = useId();
  const bodyId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  return (
    <div
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
      className="rounded-lg border border-warning/50 bg-warning/10 p-4"
    >
      <p id={titleId} className="flex items-center gap-2 text-sm font-bold text-warning">
        <TriangleAlert size={18} aria-hidden className="shrink-0" />
        {t("vehicle.offRoad.title")}
      </p>
      <p id={bodyId} className="mt-1 text-sm text-text">
        {t("vehicle.offRoad.body")}
      </p>
      <div className="mt-3 flex gap-3">
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          className="min-h-12 flex-1 rounded-lg bg-surface-high px-3 text-sm font-bold text-text active:scale-95"
        >
          {t("vehicle.offRoad.cancel")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-12 flex-1 rounded-lg bg-warning px-3 text-sm font-bold text-bg active:scale-95"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
