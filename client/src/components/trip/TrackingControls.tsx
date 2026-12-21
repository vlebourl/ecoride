import { Pause } from "lucide-react";
import { Super73ModeButton } from "@/components/Super73ModeButton";
import { useT } from "@/i18n/provider";

export interface TrackingControlsProps {
  isPaused: boolean;
  onInterrupt: () => void;
  super73Enabled?: boolean;
}

export function TrackingControls({ isPaused, onInterrupt, super73Enabled }: TrackingControlsProps) {
  const t = useT();
  return (
    <div className="flex gap-3 px-6 py-4 land:py-3">
      {super73Enabled && <Super73ModeButton enabled compact />}
      <button
        onClick={onInterrupt}
        className={`flex min-w-0 flex-1 items-center justify-center gap-4 rounded-xl py-6 land:gap-2 shadow-[0px_20px_40px_rgba(0,0,0,0.4)] active:scale-95 ${
          isPaused ? "bg-warning/20" : "bg-danger-fill"
        }`}
        aria-label={
          isPaused ? t("trip.controls.openInterruptMenuAria") : t("trip.controls.interruptAria")
        }
      >
        <Pause size={28} className={isPaused ? "text-warning" : "text-text"} fill="currentColor" />
        <span
          className={`truncate text-xl font-black uppercase tracking-widest land:text-lg land:tracking-wider ${
            isPaused ? "text-warning" : "text-text"
          }`}
        >
          {isPaused ? t("trip.controls.interrupted") : t("trip.controls.interrupt")}
        </span>
      </button>
    </div>
  );
}
