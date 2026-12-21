import type { FuelType } from "@ecoride/shared/types";
import { Check } from "lucide-react";
import { FUEL_TYPES } from "@ecoride/shared/types";
import { useT } from "@/i18n/provider";
import { VEHICLE_EDITOR_ID } from "@/lib/profile-ids";

interface ProfileVehicleEditorCardProps {
  open: boolean;
  vehicleModel: string;
  fuelType: FuelType;
  consumption: string;
  saveSuccess: boolean;
  saving: boolean;
  onVehicleModelChange: (value: string) => void;
  onFuelTypeChange: (value: FuelType) => void;
  onConsumptionChange: (value: string) => void;
  onSave: () => void;
}

export function ProfileVehicleEditorCard({
  open,
  vehicleModel,
  fuelType,
  consumption,
  saveSuccess,
  saving,
  onVehicleModelChange,
  onFuelTypeChange,
  onConsumptionChange,
  onSave,
}: ProfileVehicleEditorCardProps) {
  const t = useT();

  if (!open) return null;

  // Rendered inline right under the « Voiture de comparaison » row of the
  // settings card (critique F11), so it opens where the finger already is.
  return (
    <div
      id={VEHICLE_EDITOR_ID}
      role="region"
      aria-label={t("profile.vehicle.title")}
      className="space-y-4 px-4 pb-4"
    >
      <div className="space-y-3">
        <div>
          <label
            htmlFor="vehicle-model"
            className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            {t("profile.vehicle.model")}
          </label>
          <input
            id="vehicle-model"
            type="text"
            value={vehicleModel}
            onChange={(event) => onVehicleModelChange(event.target.value)}
            className="w-full rounded-lg bg-surface-high p-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div>
          <label
            htmlFor="vehicle-fuel"
            className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            {t("profile.vehicle.fuel")}
          </label>
          <select
            id="vehicle-fuel"
            value={fuelType}
            onChange={(event) => onFuelTypeChange(event.target.value as FuelType)}
            className="w-full rounded-lg bg-surface-high p-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {FUEL_TYPES.map((fuel) => (
              <option key={fuel} value={fuel}>
                {fuel.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="vehicle-consumption"
            className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-muted"
          >
            {t("profile.vehicle.consumption")}
          </label>
          <input
            id="vehicle-consumption"
            type="number"
            inputMode="decimal"
            value={consumption}
            onChange={(event) => onConsumptionChange(event.target.value)}
            className="w-full rounded-lg bg-surface-high p-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>
      <button
        onClick={onSave}
        disabled={saving || saveSuccess}
        className={`w-full min-h-12 rounded-lg text-sm font-bold active:scale-95 disabled:opacity-50 ${
          saveSuccess ? "bg-primary-dark text-white" : "bg-primary text-bg"
        }`}
      >
        {saveSuccess ? (
          <span className="flex items-center justify-center gap-2">
            <Check size={16} /> {t("profile.vehicle.saved")}
          </span>
        ) : saving ? (
          t("profile.vehicle.saving")
        ) : (
          t("profile.vehicle.save")
        )}
      </button>
    </div>
  );
}
