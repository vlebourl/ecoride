import { Keyboard, MapPin, Play, X } from "lucide-react";
import { Super73ModeButton } from "@/components/Super73ModeButton";
import { HeadlightIndicator } from "@/components/trip/HeadlightIndicator";
import { useT } from "@/i18n/provider";

interface TripIdleActionsProps {
  isSaving: boolean;
  destination: { label: string } | null;
  destinationLoading: boolean;
  onStart: () => void;
  onOpenDestinationSearch: () => void;
  onClearDestination: () => void;
  onOpenManual: () => void;
  super73Enabled?: boolean;
  /** Bike connected: headlight and flash, labelled, right under Démarrer (F39). */
  showLights?: boolean;
}

export function TripIdleActions({
  isSaving,
  destination,
  destinationLoading,
  onStart,
  onOpenDestinationSearch,
  onClearDestination,
  onOpenManual,
  super73Enabled,
  showLights,
}: TripIdleActionsProps) {
  const t = useT();

  return (
    <div className="space-y-3 px-6 py-6 land:space-y-2 land:py-3">
      {/* Same slot as during tracking: the bike can be paired before the trip starts. */}
      <div className="flex gap-3">
        {super73Enabled && <Super73ModeButton enabled compact />}
        <button
          onClick={onStart}
          disabled={isSaving}
          className="flex flex-1 items-center justify-center gap-4 rounded-xl bg-primary py-6 land:py-4 shadow-[0px_20px_40px_rgba(0,0,0,0.4)] active:scale-95 disabled:opacity-50"
        >
          <Play size={28} className="text-bg" fill="currentColor" />
          <span className="text-xl font-black uppercase tracking-widest text-bg">
            {isSaving ? t("trip.start.saving") : t("trip.start.label")}
          </span>
        </button>
      </div>
      {showLights && (
        <div className="flex gap-3" data-testid="idle-light-row">
          <HeadlightIndicator />
        </div>
      )}
      {/* Sideways phone: destination and manual entry share a row, so the
          bike card above keeps its room. */}
      <div className="space-y-3 land:flex land:gap-2 land:space-y-0 land:[&>*]:flex-1 land:[&>*]:min-w-0">
        {destination ? (
          <div
            className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 py-1 pr-1 pl-4"
            data-testid="destination-chip"
          >
            <MapPin size={16} className="shrink-0 text-primary-light" aria-hidden />
            <span className="flex-1 truncate text-sm font-semibold text-text">
              {destination.label}
            </span>
            {destinationLoading && (
              <span className="text-xs text-text-muted">{t("trip.navigation.search.loading")}</span>
            )}
            <button
              type="button"
              onClick={onClearDestination}
              aria-label={t("trip.navigation.clearAria")}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted active:scale-95 active:bg-surface-high"
            >
              <X size={18} aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenDestinationSearch}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-text-muted py-3 active:scale-95"
          >
            <MapPin size={16} className="text-text-muted" />
            <span className="text-sm font-medium text-text-muted">
              {t("trip.navigation.addDestination")}
            </span>
          </button>
        )}

        <button
          onClick={onOpenManual}
          className="flex w-full items-center justify-center gap-3 rounded-xl bg-surface-container py-4 active:scale-95 land:py-3"
        >
          <Keyboard size={18} className="text-text-muted" />
          <span className="text-sm font-bold text-text-muted">{t("trip.manualButton")}</span>
        </button>
      </div>
    </div>
  );
}
