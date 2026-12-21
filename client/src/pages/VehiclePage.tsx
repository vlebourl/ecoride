import { useState } from "react";
import { useNavigate } from "react-router";
import { Sun, SunDim, Check } from "lucide-react";
import { useProfile, useUpdateProfile } from "@/hooks/queries";
import { useSuper73 } from "@/hooks/useSuper73";
import { isBleSupported } from "@/lib/super73-ble";
import { Super73ModeButton } from "@/components/Super73ModeButton";
import { OffRoadConfirm } from "@/components/OffRoadConfirm";
import { AutoTripSetting } from "@/components/AutoTripSetting";
import { BatteryRangeCard } from "@/components/BatteryUsage";
import { OdometerDistanceSetting } from "@/components/OdometerDistanceSetting";
import { PageHeader } from "@/components/layout/PageHeader";
import { useT } from "@/i18n/provider";
import type { Super73Mode } from "@ecoride/shared/types";
import { MODE_FILL_CLASS, MODE_LABELS } from "@/lib/super73-labels";

const ASSIST_LEVELS = [0, 1, 2, 3, 4] as const;
const SUPER73_DEFAULT_MODES: Super73Mode[] = ["eco", "tour", "sport", "race"];

type VehiclePageUser = NonNullable<NonNullable<ReturnType<typeof useProfile>["data"]>["user"]>;
type VehicleUpdateProfile = ReturnType<typeof useUpdateProfile>;
type VehicleBleController = ReturnType<typeof useSuper73>;

interface VehicleSettingsContentProps {
  user: VehiclePageUser;
  updateProfile: VehicleUpdateProfile;
  ble: VehicleBleController;
}

/** Saves one change straight away and flashes "Saved" on the card (critique F22). */
function useLiveSave(updateProfile: VehicleUpdateProfile) {
  const [saved, setSaved] = useState(false);
  const save = (patch: Parameters<VehicleUpdateProfile["mutate"]>[0]) => {
    updateProfile.mutate(patch, {
      onSuccess: () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      },
    });
  };
  return { saved, save };
}

function SavedBadge() {
  const t = useT();
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-1 text-xs font-bold text-primary-light"
    >
      <Check size={12} aria-hidden />
      {t("vehicle.autoMode.savedBadge")}
    </span>
  );
}

/**
 * One card for everything that picks the bike's mode on its own: the mode set
 * when the bike connects, and the speed-based switch during a trip. They used
 * to be two cards with two save buttons and a hint that quoted fixed speeds
 * whatever the rider had set.
 */
function AutoModeCard({
  user,
  updateProfile,
}: {
  user: VehiclePageUser;
  updateProfile: VehicleUpdateProfile;
}) {
  const t = useT();
  const { saved, save } = useLiveSave(updateProfile);
  const [autoModeEnabled, setAutoModeEnabled] = useState(user.super73AutoModeEnabled ?? false);
  const [defaultMode, setDefaultMode] = useState<Super73Mode>(user.super73DefaultMode ?? "eco");
  const [lowSpeed, setLowSpeed] = useState(String(user.super73AutoModeLowSpeedKmh ?? 10));
  const [highSpeed, setHighSpeed] = useState(String(user.super73AutoModeHighSpeedKmh ?? 17));
  const [confirmOffRoad, setConfirmOffRoad] = useState(false);

  const applyDefaultMode = (mode: Super73Mode) => {
    setConfirmOffRoad(false);
    setDefaultMode(mode);
    save({ super73DefaultMode: mode });
  };

  // Starting every ride in Off-Road is the same road-legal risk as switching
  // to it by hand, so it gets the same inline confirmation (critique F8).
  const chooseDefaultMode = (mode: Super73Mode) => {
    if (mode === "race" && defaultMode !== "race") {
      setConfirmOffRoad(true);
      return;
    }
    applyDefaultMode(mode);
  };

  const low = Number(lowSpeed);
  const high = Number(highSpeed);
  const invalidThresholds =
    !Number.isFinite(low) || !Number.isFinite(high) || low <= 0 || high <= 0 || low >= high;

  const saveThresholds = () => {
    if (invalidThresholds) return;
    if (low === user.super73AutoModeLowSpeedKmh && high === user.super73AutoModeHighSpeedKmh)
      return;
    save({ super73AutoModeLowSpeedKmh: low, super73AutoModeHighSpeedKmh: high });
  };

  const speedInput =
    "w-20 rounded-lg bg-surface px-3 py-2.5 text-right text-base font-bold text-text tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30";

  return (
    <section className="rounded-xl bg-surface-low p-4" aria-labelledby="auto-mode-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="auto-mode-title"
          className="text-sm font-bold uppercase tracking-wider text-text-muted"
        >
          {t("vehicle.autoMode.title")}
        </h2>
        {saved && <SavedBadge />}
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-text">
          {t("vehicle.defaults.mode")}
        </legend>
        <p className="mb-2 text-xs text-text-muted">{t("vehicle.defaults.subtitle")}</p>
        <div className="grid grid-cols-4 gap-2">
          {SUPER73_DEFAULT_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={defaultMode === mode}
              onClick={() => chooseDefaultMode(mode)}
              className={`min-h-12 rounded-lg px-1 text-xs font-bold uppercase tracking-wide active:scale-95 ${
                defaultMode === mode
                  ? `${MODE_FILL_CLASS[mode]} text-bg`
                  : "bg-surface-high text-text-muted"
              }`}
            >
              {MODE_LABELS[mode]}
            </button>
          ))}
        </div>
        {confirmOffRoad && (
          <div className="mt-3">
            <OffRoadConfirm
              confirmLabel={t("vehicle.offRoad.confirmDefault")}
              onConfirm={() => applyDefaultMode("race")}
              onCancel={() => setConfirmOffRoad(false)}
            />
          </div>
        )}
      </fieldset>

      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-surface-high px-4 py-3">
        <div>
          <span className="block text-sm font-semibold text-text">
            {t("vehicle.autoMode.toggleLabel")}
          </span>
          <span className="block text-xs text-text-muted">{t("vehicle.autoMode.subtitle")}</span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoModeEnabled}
          onClick={() => {
            const next = !autoModeEnabled;
            setAutoModeEnabled(next);
            save({ super73AutoModeEnabled: next });
          }}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
            autoModeEnabled ? "bg-primary" : "bg-surface-highest"
          }`}
          aria-label={
            autoModeEnabled ? t("vehicle.autoMode.disableAria") : t("vehicle.autoMode.enableAria")
          }
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform ${
              autoModeEnabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {autoModeEnabled && (
        <div className="mt-3 space-y-2 rounded-lg bg-surface-high p-3">
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-text">{t("vehicle.autoMode.lowLabel")}</span>
            <span className="flex items-center gap-2 text-sm text-text-muted">
              <input
                type="number"
                inputMode="decimal"
                min="1"
                max="80"
                step="0.5"
                value={lowSpeed}
                onChange={(e) => setLowSpeed(e.target.value)}
                onBlur={saveThresholds}
                className={speedInput}
              />
              km/h
            </span>
          </label>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm text-text">{t("vehicle.autoMode.highLabel")}</span>
            <span className="flex items-center gap-2 text-sm text-text-muted">
              <input
                type="number"
                inputMode="decimal"
                min="1"
                max="80"
                step="0.5"
                value={highSpeed}
                onChange={(e) => setHighSpeed(e.target.value)}
                onBlur={saveThresholds}
                className={speedInput}
              />
              km/h
            </span>
          </label>
          {invalidThresholds && (
            <p className="text-xs text-danger">{t("vehicle.defaults.invalidThresholds")}</p>
          )}
        </div>
      )}
    </section>
  );
}

function VehicleSettingsContent({ user, updateProfile, ble }: VehicleSettingsContentProps) {
  const t = useT();
  const bleSupported = isBleSupported();

  return (
    <div className="flex flex-col gap-6 px-6 pb-6">
      {!bleSupported && (
        <div className="rounded-xl bg-warning/10 px-4 py-3">
          <p className="text-sm font-medium text-warning">{t("vehicle.bleUnsupported.title")}</p>
          <p className="mt-1 text-xs text-text-muted">{t("vehicle.bleUnsupported.body")}</p>
        </div>
      )}

      {/* Connection + Mode selector */}
      <section className="rounded-xl bg-surface-low p-4">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-text-muted">
          {t("vehicle.connection.title")}
        </h2>
        <Super73ModeButton enabled />
      </section>

      <BatteryRangeCard />

      <AutoModeCard user={user} updateProfile={updateProfile} />

      <AutoTripSetting />

      <OdometerDistanceSetting />

      {/* Assist level */}
      {ble.status === "connected" && ble.bikeState && (
        <>
          <section className="rounded-xl bg-surface-low p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-text-muted">
              {t("vehicle.assist.title")}
            </h2>
            <div className="flex gap-2">
              {ASSIST_LEVELS.map((level) => (
                <button
                  key={level}
                  onClick={() => ble.setAssist(level)}
                  className={`flex-1 rounded-lg py-5 text-center text-xl font-bold transition-colors active:scale-95 ${
                    ble.bikeState?.assist === level
                      ? "bg-primary text-bg"
                      : "bg-surface-high text-text-muted"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </section>

          {/* Lights */}
          <section className="rounded-xl bg-surface-low p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-text-muted">
              {t("vehicle.lights.title")}
            </h2>
            <button
              type="button"
              aria-pressed={!!ble.bikeState?.light}
              onClick={() => ble.setLight(!ble.bikeState?.light)}
              className={`flex w-full items-center justify-between rounded-lg px-6 py-5 transition-colors active:scale-[0.98] ${
                ble.bikeState?.light
                  ? "bg-primary/20 text-primary-light"
                  : "bg-surface-high text-text-muted"
              }`}
            >
              <span className="text-base font-bold">
                {ble.bikeState?.light ? t("vehicle.lights.on") : t("vehicle.lights.off")}
              </span>
              {ble.bikeState?.light ? <Sun size={24} /> : <SunDim size={24} />}
            </button>
          </section>

          {/* Info */}
          <section className="rounded-xl bg-surface-low p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-text-muted">
              {t("vehicle.info.title")}
            </h2>
            <div className="space-y-2 text-sm text-text-muted">
              <div className="flex justify-between">
                <span>{t("vehicle.info.region")}</span>
                <span className="font-medium text-text">
                  {ble.bikeState?.region === "eu"
                    ? t("vehicle.info.regionEu")
                    : t("vehicle.info.regionUs")}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t("vehicle.info.currentMode")}</span>
                <span className="font-medium text-text">
                  {ble.bikeState ? MODE_LABELS[ble.bikeState.mode] : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t("vehicle.info.assist")}</span>
                <span className="font-medium text-text">{ble.bikeState?.assist}/4</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export function VehiclePage() {
  const t = useT();
  const navigate = useNavigate();
  const { data: profileData, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const ble = useSuper73();
  const user = profileData?.user;
  const enabled = !!user?.super73Enabled;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!enabled || !user) {
    navigate("/profile", { replace: true });
    return null;
  }

  return (
    <>
      <PageHeader
        title={t("vehicle.header.title")}
        back={{ to: "/profile", label: t("vehicle.header.back") }}
      />
      <VehicleSettingsContent key={user.id} user={user} updateProfile={updateProfile} ble={ble} />
    </>
  );
}
