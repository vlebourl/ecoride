import { useState, type ReactNode } from "react";
import { Bell, BellOff, Bike, Car, ChevronDown, ChevronRight, Loader2, User } from "lucide-react";
import { MapCacheRow } from "@/components/MapCacheRow";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { BikeStartSyncRow } from "@/components/profile/BikeStartSyncRow";
import type { Super73Mode } from "@/lib/super73-ble";
import { useT } from "@/i18n/provider";
import { VEHICLE_EDITOR_ID } from "@/lib/profile-ids";

interface PushState {
  status: "loading" | "subscribed" | "unsubscribed" | "unsupported" | "denied";
  busy: boolean;
  toggle: () => void | Promise<void>;
}

interface ProfileSettingsCardProps {
  user: {
    name: string;
    email: string;
    createdAt: string;
    timezone: string | null;
    super73Enabled: boolean;
    super73DefaultMode?: Super73Mode | null;
  };
  showPersonalInfo: boolean;
  push: PushState;
  /** Whether the comparison-car editor is open under its row. */
  vehicleOpen?: boolean;
  /** The comparison-car editor, rendered inline right under its row (critique F11). */
  vehicleEditor?: ReactNode;
  bleSupported: boolean;
  onTogglePersonalInfo: () => void;
  onVehicleClick: () => void;
  onSuper73RowClick: () => void;
  formatMemberSince: (createdAt: string, timezone: string | null) => string;
}

const Divider = () => <div className="mx-4 h-px bg-white/5" />;

function DisclosureChevron({ open }: { open: boolean }) {
  return open ? (
    <ChevronDown size={18} className="shrink-0 text-text-muted" aria-hidden />
  ) : (
    <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 block text-xs font-bold uppercase tracking-widest text-text-muted">
        {label}
      </p>
      <div className="w-full rounded-lg bg-surface-high p-3 text-sm text-text">{value}</div>
    </div>
  );
}

export function ProfileSettingsCard({
  user,
  showPersonalInfo,
  push,
  vehicleOpen = false,
  vehicleEditor,
  bleSupported,
  onTogglePersonalInfo,
  onVehicleClick,
  onSuper73RowClick,
  formatMemberSince,
}: ProfileSettingsCardProps) {
  const t = useT();

  return (
    <section className="space-y-2">
      <h2 className="mb-4 text-lg font-bold tracking-tight">{t("profile.settings.title")}</h2>
      <div className="overflow-hidden rounded-xl bg-surface-low">
        <button
          onClick={onTogglePersonalInfo}
          aria-expanded={showPersonalInfo}
          className="flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-high"
        >
          <span className="flex items-center gap-4">
            <User size={20} className="text-text-muted" aria-hidden />
            <span className="text-sm font-medium">{t("profile.settings.personalInfo")}</span>
          </span>
          <DisclosureChevron open={showPersonalInfo} />
        </button>
        {showPersonalInfo && (
          <div className="space-y-3 px-4 pb-4">
            <ReadOnlyField label={t("profile.settings.name")} value={user.name} />
            <ReadOnlyField label={t("profile.settings.email")} value={user.email} />
            <ReadOnlyField
              label={t("profile.settings.memberSince")}
              value={formatMemberSince(user.createdAt, user.timezone)}
            />
          </div>
        )}

        <Divider />

        <button
          onClick={onVehicleClick}
          aria-expanded={vehicleOpen}
          aria-controls={vehicleOpen ? VEHICLE_EDITOR_ID : undefined}
          className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-surface-high"
        >
          <span className="flex min-w-0 items-center gap-4">
            <Car size={20} className="shrink-0 text-text-muted" aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">{t("profile.settings.myVehicle")}</span>
              <span className="text-xs text-text-muted">{t("profile.settings.myVehicleHint")}</span>
            </span>
          </span>
          <DisclosureChevron open={vehicleOpen} />
        </button>
        {vehicleOpen && vehicleEditor}

        <Divider />

        <NotificationsRow push={push} />

        <Divider />

        {user.super73Enabled && (
          <div className="p-4">
            <button
              type="button"
              onClick={onSuper73RowClick}
              className="flex w-full min-w-0 items-center justify-between gap-4 text-left"
            >
              <span className="flex min-w-0 items-center gap-4">
                <Bike size={20} className="shrink-0 text-primary-light" aria-hidden />
                <span className="flex flex-col items-start">
                  <span className="text-sm font-medium">
                    {t("profile.settings.super73Connected")}
                  </span>
                  {!bleSupported && (
                    <span className="text-xs text-text-muted">
                      {t("profile.settings.super73Unsupported")}
                    </span>
                  )}
                  <span className="text-xs text-primary-light">
                    {t("profile.settings.super73Enabled")}
                  </span>
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-text-muted" aria-hidden />
            </button>
          </div>
        )}
        {user.super73Enabled && <BikeStartSyncRow defaultMode={user.super73DefaultMode ?? null} />}

        <Divider />
        <MapCacheRow />
        <Divider />
        <LanguageSwitcher />
        <Divider />
        <ThemeSwitcher />
      </div>
    </section>
  );
}

/**
 * Push notifications row. When the browser has blocked them, the row explains
 * how to allow them again instead of stopping at "refusé" (critique F52).
 */
function NotificationsRow({ push }: { push: PushState }) {
  const t = useT();
  const [howToOpen, setHowToOpen] = useState(false);
  const subscribed = push.status === "subscribed";

  return (
    <div className="p-4">
      <div className="flex w-full items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {subscribed ? (
            <Bell size={20} className="shrink-0 text-primary-light" aria-hidden />
          ) : (
            <BellOff size={20} className="shrink-0 text-text-muted" aria-hidden />
          )}
          <div className="flex min-w-0 flex-col items-start">
            <span className="text-sm font-medium">{t("profile.settings.notifications")}</span>
            {push.status === "unsupported" && (
              <span className="text-xs text-text-muted">
                {t("profile.settings.notificationsUnsupported")}
              </span>
            )}
            {push.status === "denied" && (
              <span className="text-xs text-text-muted">
                {t("profile.settings.notificationsDenied")}
              </span>
            )}
            {subscribed && (
              <span className="text-xs text-primary-light">
                {t("profile.settings.notificationsEnabled")}
              </span>
            )}
          </div>
        </div>
        {(subscribed || push.status === "unsubscribed") && (
          <button
            onClick={push.toggle}
            disabled={push.busy}
            aria-label={
              subscribed
                ? t("profile.settings.notificationsDisableAria")
                : t("profile.settings.notificationsEnableAria")
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50 ${
              subscribed ? "bg-primary" : "bg-surface-high"
            }`}
          >
            {push.busy ? (
              <Loader2 size={14} className="mx-auto animate-spin text-text-muted" />
            ) : (
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform ${
                  subscribed ? "translate-x-6" : "translate-x-1"
                }`}
              />
            )}
          </button>
        )}
      </div>
      {push.status === "denied" && (
        <div className="mt-1 pl-9">
          <button
            type="button"
            onClick={() => setHowToOpen((open) => !open)}
            aria-expanded={howToOpen}
            aria-controls="notifications-howto"
            className="flex min-h-11 items-center gap-1 text-sm font-bold text-primary-light"
          >
            {t("profile.settings.notificationsHowTo")}
            <DisclosureChevron open={howToOpen} />
          </button>
          {howToOpen && (
            <div
              id="notifications-howto"
              className="space-y-2 rounded-lg bg-surface-high p-3 text-sm text-text-muted"
            >
              <p>{t("profile.settings.notificationsHowToBrowser")}</p>
              <p>{t("profile.settings.notificationsHowToApp")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
