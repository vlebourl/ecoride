import { useState } from "react";
import type { Trip } from "@ecoride/shared/types";
import { ChevronRight, X } from "lucide-react";
import { useCreateTripPresetFromTrip, useTrips } from "@/hooks/queries";
import { useI18n } from "@/i18n/provider";
import { fmt } from "@/lib/format-number";
import { tripLabelKey } from "@/lib/trip-utils";

const RECENT_TRIPS_LIMIT = 8;

interface PresetFromTripPickerProps {
  onClose: () => void;
  onCreated: () => void;
}

/**
 * « Créer depuis un trajet récent » (critique F15): lists the last trips and
 * turns the chosen one into a preset, through the same endpoint the Stats trip
 * sheet uses. Mounted only while open, so Profil doesn't fetch trips otherwise.
 */
export function PresetFromTripPicker({ onClose, onCreated }: PresetFromTripPickerProps) {
  const { t, locale } = useI18n();
  const { data, isPending, isError } = useTrips(1, RECENT_TRIPS_LIMIT);
  const createPreset = useCreateTripPresetFromTrip();
  const [selected, setSelected] = useState<Trip | null>(null);
  const [label, setLabel] = useState("");

  const dateFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const describe = (trip: Trip) =>
    t("profile.presets.fromTripItem", {
      date: dateFormat.format(new Date(trip.startedAt)),
      km: fmt(Number(trip.distanceKm), 1),
      min: fmt(trip.durationSec / 60, 0),
    });

  const pick = (trip: Trip) => {
    createPreset.reset();
    setSelected(trip);
    setLabel(t(tripLabelKey(trip.startedAt)));
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !label.trim()) return;
    createPreset.mutate({ tripId: selected.id, label: label.trim() }, { onSuccess: onCreated });
  };

  const trips = data?.trips ?? [];

  return (
    <div
      className="space-y-3 rounded-xl bg-surface-low p-4"
      role="region"
      aria-labelledby="preset-from-trip-title"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="preset-from-trip-title" className="text-sm font-bold text-text">
          {t("profile.presets.fromTripTitle")}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("profile.presets.fromTripClose")}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-text-muted active:bg-surface-high"
        >
          <X size={18} />
        </button>
      </div>

      {selected ? (
        <form onSubmit={submit} className="space-y-3">
          <p className="text-sm text-text-muted">{describe(selected)}</p>
          <label className="block">
            <span className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-muted">
              {t("profile.presets.fromTripLabel")}
            </span>
            <input
              type="text"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              maxLength={80}
              required
              className="w-full rounded-lg bg-surface-high p-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </label>
          {createPreset.isError && (
            <p role="alert" className="text-sm text-danger">
              {t("profile.presets.fromTripError")}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="min-h-12 flex-1 rounded-lg bg-surface-high px-4 text-sm font-bold text-text active:scale-95"
            >
              {t("profile.presets.fromTripBack")}
            </button>
            <button
              type="submit"
              disabled={createPreset.isPending || !label.trim()}
              className="min-h-12 flex-1 rounded-lg bg-primary px-4 text-sm font-bold text-bg active:scale-95 disabled:opacity-50"
            >
              {t("profile.presets.fromTripSave")}
            </button>
          </div>
        </form>
      ) : isPending ? (
        <p role="status" className="text-sm text-text-muted">
          {t("profile.presets.fromTripLoading")}
        </p>
      ) : isError ? (
        <p role="alert" className="text-sm text-danger">
          {t("profile.presets.fromTripLoadError")}
        </p>
      ) : trips.length === 0 ? (
        <p className="text-sm text-text-muted">{t("profile.presets.fromTripEmpty")}</p>
      ) : (
        <ul className="space-y-2">
          {trips.map((trip) => (
            <li key={trip.id}>
              <button
                type="button"
                onClick={() => pick(trip)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg bg-surface-high px-4 py-3 text-left active:scale-[0.98]"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-text">
                    {t(tripLabelKey(trip.startedAt))}
                  </span>
                  <span className="block text-xs text-text-muted">{describe(trip)}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
