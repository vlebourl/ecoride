import { useState } from "react";
import type { TripPreset } from "@ecoride/shared/types";
import { Plus } from "lucide-react";
import { PresetFromTripPicker } from "@/components/profile/PresetFromTripPicker";
import { useT } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";

interface ProfileTripPresetsSectionProps {
  tripPresets: TripPreset[];
  deletePending: boolean;
  onDelete: (tripPresetId: string, label: string) => void;
  /** Shown under the list when the last deletion failed. */
  deleteError?: string | null;
}

export function ProfileTripPresetsSection({
  tripPresets,
  deletePending,
  onDelete,
  deleteError = null,
}: ProfileTripPresetsSectionProps) {
  const t = useT();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [created, setCreated] = useState(false);

  const openPicker = () => {
    setCreated(false);
    setPickerOpen(true);
  };

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold tracking-tight">{t("profile.presets.title")}</h2>
        <p className="mt-1 text-sm text-text-muted">{t("profile.presets.subtitle")}</p>
      </div>
      <div className="space-y-3">
        {tripPresets.length === 0 ? (
          <div className="rounded-xl bg-surface-low p-5 text-sm text-text-muted">
            {t("profile.presets.empty")}
          </div>
        ) : (
          tripPresets.map((tripPreset) => (
            <div
              key={tripPreset.id}
              className="flex items-center justify-between gap-4 rounded-xl bg-surface-low p-5"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-text">{tripPreset.label}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {fmt(tripPreset.distanceKm, 1)} {t("profile.stats.kmUnit")}
                  {tripPreset.durationSec != null
                    ? ` · ${fmt(tripPreset.durationSec / 60, 0)} min`
                    : ` · ${t("profile.presets.customDuration")}`}
                </p>
              </div>
              <button
                onClick={() => onDelete(tripPreset.id, tripPreset.label)}
                disabled={deletePending}
                className="min-h-11 shrink-0 rounded-lg bg-danger/10 px-4 text-sm font-bold text-danger active:scale-95 disabled:opacity-50"
              >
                {t("profile.presets.delete")}
              </button>
            </div>
          ))
        )}
        {deleteError && (
          <p role="alert" className="text-sm text-danger">
            {deleteError}
          </p>
        )}
        {created && (
          <p role="status" className="text-sm text-primary-light">
            {t("profile.presets.fromTripCreated")}
          </p>
        )}
        {pickerOpen ? (
          <PresetFromTripPicker
            onClose={() => setPickerOpen(false)}
            onCreated={() => {
              setPickerOpen(false);
              setCreated(true);
            }}
          />
        ) : (
          <button
            type="button"
            onClick={openPicker}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 text-sm font-bold text-primary-light active:scale-95"
          >
            <Plus size={16} aria-hidden />
            {t("profile.presets.fromTrip")}
          </button>
        )}
      </div>
    </section>
  );
}
