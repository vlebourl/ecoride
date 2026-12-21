import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/i18n/provider";

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  /** Body text or extra content under the title. */
  children?: ReactNode;
  confirmLabel: string;
  /** Defaults to « Annuler ». */
  cancelLabel?: string;
  /** "danger" paints the confirm button red: deleting, wiping, irreversible. */
  tone?: "default" | "danger";
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * In-app replacement for `window.confirm` (critique F14): a bottom sheet with a
 * dialog role, focus on the safe action, Escape and a tap outside to cancel,
 * and focus handed back to whatever opened it.
 */
export function ConfirmSheet({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  tone = "default",
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  const t = useT();
  const titleId = useId();
  const bodyId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelRef.current?.focus();
    return () => opener?.focus();
  }, [open]);

  if (!open) return null;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onCancel();
      return;
    }
    // Two buttons: keep Tab inside the sheet.
    if (event.key === "Tab") {
      const next =
        document.activeElement === cancelRef.current ? confirmRef.current : cancelRef.current;
      event.preventDefault();
      next?.focus();
    }
  };

  const confirmClass = tone === "danger" ? "bg-danger-fill text-white" : "bg-primary text-bg";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={children ? bodyId : undefined}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[70] flex items-end justify-center land:items-center land:pl-[calc(5rem+env(safe-area-inset-left,0px))]"
    >
      <div className="absolute inset-0 bg-black/60" aria-hidden="true" onClick={onCancel} />
      <div className="relative w-full max-w-lg rounded-t-2xl bg-surface-container p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] land:rounded-2xl land:pb-6">
        <h2 id={titleId} className="text-lg font-bold text-text">
          {title}
        </h2>
        {children && (
          <div id={bodyId} className="mt-2 text-sm text-text-muted">
            {children}
          </div>
        )}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row land:flex-row">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-12 flex-1 rounded-xl bg-surface-high px-4 text-sm font-bold text-text active:scale-95"
          >
            {cancelLabel ?? t("confirmSheet.cancel")}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className={`min-h-12 flex-1 rounded-xl px-4 text-sm font-bold active:scale-95 disabled:opacity-50 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
