import { useCallback } from "react";
import { useLocation } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BottomNav } from "./BottomNav";
import { AnimatedOutlet } from "./AnimatedOutlet";
import { RideInProgressPill } from "./RideInProgressPill";
import { Super73Provider } from "@/components/Super73Provider";
import { BatteryUsageRecorder } from "@/components/BatteryUsage";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { GpsTrackingProvider } from "@/hooks/useGpsTracking";
import { AutoTripController } from "@/hooks/useAutoTrip";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useSwipeNavigation } from "@/hooks/useSwipeNavigation";

export function AppShell() {
  const queryClient = useQueryClient();
  const location = useLocation();
  useOfflineSync();
  const swipe = useSwipeNavigation();

  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, [queryClient]);

  return (
    <GpsTrackingProvider>
      <Super73Provider>
        <AutoTripController />
        <BatteryUsageRecorder />
        <div
          className="flex h-full flex-col bg-bg pt-[env(safe-area-inset-top)]"
          onTouchStart={swipe.onTouchStart}
          onTouchMove={swipe.onTouchMove}
          onTouchEnd={swipe.onTouchEnd}
        >
          {/* Sideways phone: the nav moves to a left rail (see BottomNav), so the
              reserved strip moves from the bottom to the left edge. */}
          <main className="flex-1 overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom,0px))] land:pb-[env(safe-area-inset-bottom,0px)] land:pl-[calc(5rem+env(safe-area-inset-left,0px))] land:pr-[env(safe-area-inset-right,0px)]">
            <PullToRefresh onRefresh={handleRefresh} scrollKey={location.pathname}>
              <AnimatedOutlet
                dragX={swipe.dragX}
                direction={swipe.direction}
                isAnimating={swipe.isAnimating}
                onAnimationDone={swipe.onAnimationDone}
              />
            </PullToRefresh>
          </main>
          <BottomNav />
          <RideInProgressPill />
        </div>
      </Super73Provider>
    </GpsTrackingProvider>
  );
}
