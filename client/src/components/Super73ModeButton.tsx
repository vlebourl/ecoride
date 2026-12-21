import { useState } from "react";
import { BluetoothOff, Loader2, Star } from "lucide-react";
import { OffRoadConfirm } from "@/components/OffRoadConfirm";
import { useSuper73, type BleStatus, type Super73TripModeSelection } from "@/hooks/useSuper73";
import { nextCycleSelection } from "@/lib/super73-mode-cycle";
import { useT } from "@/i18n/provider";
import { MODE_FILL_CLASS, MODE_LABELS } from "@/lib/super73-labels";
import type { TranslationKey } from "@/i18n/locales/fr";

interface Props {
  enabled: boolean;
  compact?: boolean;
  /**
   * With `compact`: fill the parent instead of the fixed 4.75rem column. The
   * sideways cockpit uses it so the mode switch is a glove-size target.
   */
  large?: boolean;
}

const COMPACT_LOOK: Record<
  Super73TripModeSelection,
  { className: string; shortLabel: string; ariaKey: TranslationKey }
> = {
  auto: {
    className: "border-[#60A5FA]/40 bg-[#60A5FA]/10",
    shortLabel: "Auto",
    ariaKey: "super73.compact.modeAuto",
  },
  race: {
    className: "border-warning/50 bg-warning/15",
    shortLabel: MODE_LABELS.race,
    ariaKey: "super73.compact.modeOffRoad",
  },
  eco: {
    className: "border-primary/40 bg-primary/10",
    shortLabel: MODE_LABELS.eco,
    ariaKey: "super73.compact.modeEpac",
  },
};

function StatusDot({ status, size = "md" }: { status: BleStatus; size?: "sm" | "md" }) {
  const color =
    status === "connected"
      ? "bg-primary"
      : status === "connecting"
        ? "bg-warning animate-pulse"
        : status === "error"
          ? "bg-danger"
          : "bg-text-muted";
  const px = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  return <span className={`inline-block rounded-full ${px} ${color}`} />;
}

function CompactModeIcon({
  selection,
  size = 18,
}: {
  selection: Super73TripModeSelection;
  size?: number;
}) {
  if (selection === "auto") {
    return <Star size={size} className="text-[#60A5FA]" fill="currentColor" aria-hidden="true" />;
  }

  if (selection === "race") {
    return (
      <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
        <path d="M9 2 L16 15 H2 Z" className="fill-warning" />
      </svg>
    );
  }

  return (
    <span
      className="rounded-full bg-primary"
      style={{ width: size - 2, height: size - 2 }}
      aria-hidden="true"
    />
  );
}

export function Super73ModeButton({ enabled, compact = false, large = false }: Props) {
  const t = useT();
  const ble = useSuper73();

  if (!enabled || ble.status === "unsupported") return null;

  // ---- Compact mode: fixed-size control for TripPage header ----
  // Min touch target: 48×48 (iOS HIG)
  if (compact) {
    // Explicit width: `aspect-square` on a stretched flex item gave the browser no
    // width to derive, so the button collapsed to a 20px sliver. 4.75rem matches
    // the height of the Start / Interrupt buttons it sits beside (py-6 + 28px).
    const compactBaseClass =
      "flex w-[4.75rem] shrink-0 self-stretch items-center justify-center rounded-2xl border active:scale-95";

    if (ble.status === "disconnected") {
      return (
        <button
          onClick={ble.connect}
          className={`${compactBaseClass} border-surface-highest bg-surface-container`}
          aria-label={t("super73.compact.disconnectedAria")}
        >
          <BluetoothOff size={18} className="text-text-muted" />
        </button>
      );
    }

    if (ble.status === "connecting") {
      return (
        <div
          className={`${compactBaseClass} border-surface-highest bg-surface-container`}
          aria-label={t("super73.compact.connectingAria")}
        >
          <Loader2 size={18} className="animate-spin text-warning" />
        </div>
      );
    }

    if (ble.status === "error") {
      return (
        <button
          onClick={ble.connect}
          className={`${compactBaseClass} border-surface-highest bg-surface-container`}
          aria-label={t("super73.compact.disconnectedAria")}
        >
          <BluetoothOff size={18} className="text-text-muted" />
        </button>
      );
    }

    // Visible text, not just the icon: on the handlebar the rider must read the
    // mode at a glance instead of decoding a shape and colour.
    return <ConnectedCompactButton large={large} />;
  }

  // ---- Full mode: large controls for VehiclePage (glove-friendly) ----
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StatusDot status={ble.status} />
          <span className="text-base font-semibold text-text">
            {ble.status === "connected"
              ? t("super73.full.connected")
              : ble.status === "connecting"
                ? t("super73.full.connecting")
                : ble.status === "error"
                  ? t("super73.full.error")
                  : t("super73.full.disconnected")}
          </span>
        </div>
        {ble.status === "connected" ? (
          <button
            onClick={ble.disconnect}
            className="h-12 rounded-xl bg-surface-high px-5 text-sm font-bold text-text-muted active:scale-95"
          >
            {t("super73.full.disconnect")}
          </button>
        ) : (
          <button
            onClick={ble.connect}
            disabled={ble.status === "connecting"}
            className="h-12 rounded-xl bg-primary px-6 text-sm font-bold text-bg active:scale-95 disabled:opacity-50"
          >
            {ble.status === "connecting" ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              t("super73.full.connect")
            )}
          </button>
        )}
      </div>

      {ble.error && <p className="text-sm text-danger">{ble.error}</p>}

      {ble.status === "connected" && ble.bikeState && <FullModeGrid />}
    </div>
  );
}

const FULL_MODES = ["eco", "tour", "sport", "race"] as const;

/**
 * Mon vélo mode grid. Every mode applies in one tap except Off-Road, which
 * first asks for an inline confirmation because it is not road-legal
 * (critique F8). The active mode uses the same fill as every other screen.
 */
function FullModeGrid() {
  const t = useT();
  const ble = useSuper73();
  const [confirmOffRoad, setConfirmOffRoad] = useState(false);
  const current = ble.bikeState?.mode;

  const choose = (mode: (typeof FULL_MODES)[number]) => {
    if (mode === "race" && current !== "race") {
      setConfirmOffRoad(true);
      return;
    }
    setConfirmOffRoad(false);
    void ble.setMode(mode);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {FULL_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={current === mode}
            onClick={() => choose(mode)}
            className={`min-h-16 rounded-xl px-4 py-4 text-center text-base font-bold uppercase tracking-wider transition-colors active:scale-95 ${
              current === mode
                ? `${MODE_FILL_CLASS[mode]} text-bg`
                : "bg-surface-high text-text-muted"
            }`}
          >
            {MODE_LABELS[mode]}
          </button>
        ))}
      </div>
      {confirmOffRoad && (
        <OffRoadConfirm
          confirmLabel={t("vehicle.offRoad.confirm")}
          onConfirm={() => {
            setConfirmOffRoad(false);
            void ble.setMode("race");
          }}
          onCancel={() => setConfirmOffRoad(false)}
        />
      )}
      <p className="text-xs text-text-muted">{t("vehicle.modes.epacHint")}</p>
    </div>
  );
}

/**
 * One tap on the handlebar changes the motor's power and legal class, and that
 * tap can be a bump. The button itself shows the new mode in large text, and a
 * haptic pulse confirms the change without looking (a double pulse for
 * Off-Road, which is not road-legal).
 */
function ConnectedCompactButton({ large }: { large: boolean }) {
  const t = useT();
  const ble = useSuper73();
  const selection = ble.tripModeSelection;
  const look = COMPACT_LOOK[selection];

  const cycle = () => {
    const next = nextCycleSelection(selection, ble.bikeState?.assist);
    navigator.vibrate?.(next === "race" ? [60, 40, 60] : 40);
    void ble.cycleTripModeSelection();
  };

  // No headlight badge here: the trip header's HeadlightIndicator is the one
  // headlight element, and it is an actual control. A second, non-interactive
  // light icon inside the mode button read as a control that wasn't one.
  return (
    <button
      onClick={cycle}
      data-mode={selection}
      className={`flex ${large ? "w-full flex-1 gap-2" : "w-[4.75rem] shrink-0 gap-1"} self-stretch items-center justify-center rounded-2xl border active:scale-95 ${look.className} flex-col`}
      aria-label={t(look.ariaKey)}
    >
      <CompactModeIcon selection={selection} size={large ? 28 : 18} />
      <span
        aria-hidden="true"
        className={`${large ? "text-[15px]" : "text-[11px]"} font-black uppercase leading-none tracking-wide text-text`}
      >
        {look.shortLabel}
      </span>
    </button>
  );
}
