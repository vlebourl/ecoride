import { useState } from "react";
import { Flashlight, Lightbulb, LightbulbOff } from "lucide-react";
import { useT } from "@/i18n/provider";
import { useSuper73 } from "@/hooks/useSuper73";

/**
 * Headlight on/off control for the trip screen, fed by the already-decoded
 * `Super73State.light` BLE bit. Grouped with the battery indicator in the page
 * header so all bike telemetry sits together.
 *
 * It holds no local state: what it renders is always the light bit the bike
 * last reported, so a write the bike refuses shows up as the icon staying put
 * instead of the UI sitting on an optimistic value.
 */
interface HeadlightIndicatorProps {
  /**
   * "tall": the ride controls. Portrait: two big buttons side by side in a row
   * above the map. Sideways phone: a vertical strip beside the map. Both carry a
   * text label and are sized for winter gloves, to be hit blind on the handlebar.
   */
  variant?: "compact" | "tall";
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

  if (variant === "tall") {
    const tall =
      "flex min-h-0 w-full flex-1 flex-row items-center justify-center gap-3 rounded-2xl text-lg font-black uppercase tracking-wider active:scale-95 disabled:opacity-50 land:flex-col land:gap-2 land:text-xs";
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
          className={`${tall} ${
            on
              ? "bg-warning/20 text-warning ring-2 ring-warning/40"
              : "bg-surface-low/80 text-text-muted"
          }`}
        >
          {on ? <Lightbulb size={36} aria-hidden /> : <LightbulbOff size={36} aria-hidden />}
          <span aria-hidden="true">{t("super73.headlight.lightShort")}</span>
        </button>
        <button
          type="button"
          data-testid="ride-flash"
          aria-label={t("super73.headlight.flash")}
          disabled={!connected || flashing}
          onClick={flash}
          className={`${tall} bg-surface-low/80 text-text-muted`}
        >
          <Flashlight size={36} aria-hidden />
          <span aria-hidden="true">{t("super73.headlight.flashShort")}</span>
        </button>
      </>
    );
  }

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
        // min-h-11/min-w-11 = 44px, the WCAG 2.5.5 / Apple HIG floor. This is aimed
        // one-handed while riding, on a screen that is moving, so it is sized as a
        // real target rather than to match the passive indicator beside it (#357).
        className={`flex min-h-11 min-w-11 items-center justify-center rounded-lg active:scale-95 disabled:opacity-50 ${
          on ? "bg-warning/20 text-warning" : "bg-surface-low/80 text-text-dim"
        }`}
      >
        {on ? <Lightbulb size={24} aria-hidden /> : <LightbulbOff size={24} aria-hidden />}
      </button>
      <button
        type="button"
        data-testid="headlight-flash"
        aria-label={t("super73.headlight.flash")}
        disabled={!connected || flashing}
        onClick={flash}
        className="flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-surface-low/80 text-text-dim active:scale-95 disabled:opacity-50"
      >
        <Flashlight size={24} aria-hidden />
      </button>
    </>
  );
}
