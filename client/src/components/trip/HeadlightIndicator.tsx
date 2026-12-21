import { useState } from "react";
import { Flashlight, Lightbulb, LightbulbOff } from "lucide-react";
import { useT } from "@/i18n/provider";
import { useSuper73 } from "@/hooks/useSuper73";

/**
 * Headlight on/off and flash controls for the trip screen, fed by the
 * already-decoded `Super73State.light` BLE bit.
 *
 * It holds no local state: what it renders is always the light bit the bike
 * last reported, so a write the bike refuses shows up as the icon staying put
 * instead of the UI sitting on an optimistic value.
 */
interface HeadlightIndicatorProps {
  /**
   * "compact": before a ride, a row of two labelled buttons with the idle
   * actions, within thumb reach and named like the ride controls (critique F39;
   * they used to be bare icons in the page header).
   * "tall": the ride controls. Portrait: two big buttons side by side in a row
   * above the map. Sideways phone: a vertical strip beside the map. Both carry a
   * text label and are sized for winter gloves, to be hit blind on the handlebar.
   *
   * "cockpit": the sideways Super73 cockpit's control column. The headlight is
   * set once per ride, so its button is small; the flash is hit blind with
   * winter gloves on, so it takes the room.
   */
  variant?: "compact" | "tall" | "cockpit";
}

export function HeadlightIndicator({ variant = "compact" }: HeadlightIndicatorProps = {}) {
  const t = useT();
  const { status, bikeState, setLight, flashLight } = useSuper73();
  const [flashing, setFlashing] = useState(false);

  // Unknown bike state: hide, same as the sibling BatteryIndicator.
  if (!bikeState) return null;

  const on = bikeState.light;
  const connected = status === "connected";

  const flash = () => {
    setFlashing(true);
    void flashLight().finally(() => setFlashing(false));
  };

  if (variant === "tall" || variant === "cockpit") {
    const cockpit = variant === "cockpit";
    const base =
      "flex min-h-0 w-full flex-row items-center justify-center gap-3 rounded-2xl text-lg font-black uppercase tracking-wider active:scale-95 disabled:opacity-50 land:flex-col land:gap-2 land:text-xs";
    const tall = `${base} flex-1`;
    const lightClass = cockpit
      ? "flex h-14 w-full shrink-0 flex-row items-center justify-center gap-2 rounded-2xl text-xs font-black uppercase tracking-wider active:scale-95 disabled:opacity-50"
      : tall;
    const flashClass = cockpit ? `${base} flex-[1.4]` : tall;
    const lightIcon = cockpit ? 22 : 36;
    const flashIcon = cockpit ? 42 : 36;
    return (
      <>
        <button
          type="button"
          data-testid="ride-headlight"
          data-state={on ? "on" : "off"}
          aria-pressed={on}
          aria-label={on ? t("super73.headlight.turnOff") : t("super73.headlight.turnOn")}
          disabled={!connected}
          onClick={() => void setLight(!on)}
          className={`${lightClass} ${
            on
              ? "bg-warning/20 text-warning ring-2 ring-warning/40"
              : "bg-surface-low/80 text-text-muted"
          }`}
        >
          {on ? (
            <Lightbulb size={lightIcon} aria-hidden />
          ) : (
            <LightbulbOff size={lightIcon} aria-hidden />
          )}
          <span aria-hidden="true">{t("super73.headlight.lightShort")}</span>
        </button>
        <button
          type="button"
          data-testid="ride-flash"
          aria-label={t("super73.headlight.flash")}
          disabled={!connected || flashing}
          onClick={flash}
          className={`${flashClass} bg-surface-low/80 text-text-muted`}
        >
          <Flashlight size={flashIcon} aria-hidden />
          <span aria-hidden="true">{t("super73.headlight.flashShort")}</span>
        </button>
      </>
    );
  }

  const row =
    "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-black uppercase tracking-wider active:scale-95 disabled:opacity-50";
  return (
    <>
      <button
        type="button"
        data-testid="headlight-indicator"
        data-state={on ? "on" : "off"}
        aria-pressed={on}
        aria-label={on ? t("super73.headlight.turnOff") : t("super73.headlight.turnOn")}
        disabled={!connected}
        onClick={() => void setLight(!on)}
        // min-h-12 = 48px, above the WCAG 2.5.5 / Apple HIG 44px floor (#357).
        className={`${row} ${
          on
            ? "bg-warning/20 text-warning ring-2 ring-warning/40"
            : "bg-surface-container text-text-muted"
        }`}
      >
        {on ? <Lightbulb size={22} aria-hidden /> : <LightbulbOff size={22} aria-hidden />}
        <span aria-hidden="true">{t("super73.headlight.lightShort")}</span>
      </button>
      <button
        type="button"
        data-testid="headlight-flash"
        aria-label={t("super73.headlight.flash")}
        disabled={!connected || flashing}
        onClick={flash}
        className={`${row} bg-surface-container text-text-muted`}
      >
        <Flashlight size={22} aria-hidden />
        <span aria-hidden="true">{t("super73.headlight.flashShort")}</span>
      </button>
    </>
  );
}
