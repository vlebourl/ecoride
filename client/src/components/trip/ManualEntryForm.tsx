import { useId } from "react";
import { CloudOff } from "lucide-react";
import type { TripPreset } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";

export interface ManualEntryFormProps {
  manualKm: string;
  setManualKm: (v: string) => void;
  manualMinutes: string;
  setManualMinutes: (v: string) => void;
  manualPresetId: string;
  setManualPresetId: (v: string) => void;
  manualStartedAt: string;
  setManualStartedAt: (v: string) => void;
  onPresetChange: (value: string) => void;
  tripPresets: TripPreset[];
  /** startedAtIso is null when the user left the date field empty (= "now"). */
  onSubmit: (km: number, durationSec: number, startedAtIso: string | null) => void;
  onCancel: () => void;
  isSaving: boolean;
  saveError: string;
}

const LABEL = "mb-2 block text-xs font-bold uppercase tracking-widest text-text-muted";
const FIELD =
  "w-full rounded-lg bg-surface-high p-4 focus:outline-none focus:ring-2 focus:ring-primary/30 land:p-3";
/**
 * The value is big and bold; the placeholder is small, regular weight and
 * dimmed, so an empty field cannot be read as "0.0" already entered (F43).
 */
const NUMBER_FIELD =
  "text-2xl font-bold text-text placeholder:text-base placeholder:font-normal placeholder:text-text-dim land:text-xl";

/** Mirrors the submit handler's durationSec calculation so render-time bounds stay in sync. */
export function computeManualDurationSec(manualKm: string, manualMinutes: string): number {
  if (manualMinutes) {
    const m = parseInt(manualMinutes);
    if (Number.isFinite(m) && m > 0) return m * 60;
  }
  const km = parseFloat(manualKm);
  if (Number.isFinite(km) && km > 0) return Math.round((km / 15) * 3600);
  return 0;
}

/** Latest valid local startedAt — endedAt = startedAt + durationSec must not exceed `now`. */
export function maxStartedAtLocal(durationSec: number, now: Date = new Date()): string {
  const maxStart = new Date(now.getTime() - durationSec * 1000);
  const offsetMs = maxStart.getTimezoneOffset() * 60_000;
  return new Date(maxStart.getTime() - offsetMs).toISOString().slice(0, 16);
}

/**
 * Convert the form's local datetime into an ISO startedAt, clamped so `endedAt = startedAt +
 * durationSec` cannot land in the future (the server rejects any endedAt > now + 60s).
 */
export function clampManualStartedAtIso(
  localValue: string,
  durationSec: number,
  now: Date = new Date(),
): string {
  const chosenMs = new Date(localValue).getTime();
  const maxStartMs = now.getTime() - durationSec * 1000;
  return new Date(Math.min(chosenMs, maxStartMs)).toISOString();
}

export function ManualEntryForm({
  manualKm,
  setManualKm,
  manualMinutes,
  setManualMinutes,
  manualPresetId,
  setManualPresetId,
  manualStartedAt,
  setManualStartedAt,
  onPresetChange,
  tripPresets,
  onSubmit,
  onCancel,
  isSaving,
  saveError,
}: ManualEntryFormProps) {
  const t = useT();
  const saveHintId = useId();
  const durationSecPreview = computeManualDurationSec(manualKm, manualMinutes);
  const missingDistance = !manualKm || !(parseFloat(manualKm) > 0);
  return (
    <div className="min-h-0 overflow-y-auto px-6 pb-4 land:pt-3">
      {/* Sideways phone: the map is hidden (TripPage) and the fields sit in two
          columns, so the form is not one squeezed scroll (critique F44). */}
      <form
        className="rounded-xl bg-surface-container p-6 land:grid land:grid-cols-2 land:gap-x-6 land:p-4"
        data-testid="manual-entry-form"
        onSubmit={(e) => {
          e.preventDefault();
          const km = parseFloat(manualKm);
          if (km > 0) {
            const durationSec = manualMinutes
              ? parseInt(manualMinutes) * 60
              : Math.round((km / 15) * 3600); // Fallback: estimate ~15 km/h
            const startedAtIso = manualStartedAt
              ? clampManualStartedAtIso(manualStartedAt, durationSec)
              : null;
            onSubmit(km, durationSec, startedAtIso);
          }
        }}
      >
        <div className="land:col-span-2">
          <h2 className="mb-4 text-lg font-bold land:mb-1">{t("trip.manual.title")}</h2>
          <p className="mb-4 text-sm text-text-muted land:mb-3">{t("trip.manual.subtitle")}</p>
        </div>
        <div>
          <label htmlFor="manual-preset-select" className={LABEL}>
            {t("trip.manual.presetLabel")}
          </label>
          <select
            id="manual-preset-select"
            value={manualPresetId}
            onChange={(e) => onPresetChange(e.target.value)}
            className={`${FIELD} mb-4 text-base font-bold text-text`}
          >
            <option value="custom">{t("trip.manual.custom")}</option>
            {tripPresets.map((tripPreset) => (
              <option key={tripPreset.id} value={tripPreset.id}>
                {tripPreset.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="manual-distance-input" className={LABEL}>
            {t("trip.manual.distanceLabel")}
          </label>
          <input
            id="manual-distance-input"
            type="number"
            inputMode="decimal"
            value={manualKm}
            onChange={(e) => {
              setManualPresetId("custom");
              setManualKm(e.target.value);
            }}
            placeholder={t("trip.manual.distancePlaceholder")}
            className={`${FIELD} mb-4 ${NUMBER_FIELD}`}
          />
        </div>
        <div>
          <label htmlFor="manual-duration-input" className={LABEL}>
            {t("trip.manual.durationLabel")}
          </label>
          <input
            id="manual-duration-input"
            type="number"
            inputMode="numeric"
            value={manualMinutes}
            onChange={(e) => {
              setManualPresetId("custom");
              setManualMinutes(e.target.value);
            }}
            placeholder={t("trip.manual.durationPlaceholder")}
            className={`${FIELD} mb-4 ${NUMBER_FIELD}`}
          />
        </div>
        <div>
          <label htmlFor="manual-datetime-input" className={LABEL}>
            {t("trip.manual.dateTimeLabel")}
          </label>
          <input
            id="manual-datetime-input"
            type="datetime-local"
            value={manualStartedAt}
            max={maxStartedAtLocal(durationSecPreview)}
            onChange={(e) => setManualStartedAt(e.target.value)}
            className={`${FIELD} mb-2 text-base font-bold text-text`}
          />
          <p className="mb-4 text-xs text-text-muted">{t("trip.manual.dateTimeHelper")}</p>
        </div>
        <div className="flex gap-3 land:col-span-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl bg-surface-high py-4 text-sm font-bold text-text-muted active:scale-95 land:py-3"
          >
            {t("trip.manual.cancel")}
          </button>
          <button
            type="submit"
            disabled={isSaving || missingDistance}
            aria-describedby={missingDistance ? saveHintId : undefined}
            className="flex-1 rounded-xl bg-primary py-4 text-sm font-black uppercase tracking-widest text-bg active:scale-95 disabled:opacity-50 land:py-3"
          >
            {isSaving ? "..." : t("trip.manual.save")}
          </button>
        </div>
        {/* A greyed-out Enregistrer said nothing about why (critique F43). */}
        {missingDistance && (
          <p
            id={saveHintId}
            data-testid="manual-save-hint"
            className="mt-2 text-center text-xs font-semibold text-text-muted land:col-span-2"
          >
            {t("trip.manual.saveDisabledHint")}
          </p>
        )}
        {saveError && (
          <div className="mt-4 rounded-xl bg-primary/10 p-4 land:col-span-2">
            <div className="flex items-center gap-3">
              <CloudOff size={16} className="shrink-0 text-primary-light" />
              <span className="text-sm font-medium text-primary-light">{saveError}</span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
