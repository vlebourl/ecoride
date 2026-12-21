import { useCallback, useEffect, useState } from "react";
import type { Trip } from "@ecoride/shared/types";
import { useCreateTripPresetFromTrip, useDeleteTrip, useTrip } from "@/hooks/queries";
import { useT } from "@/i18n/provider";
import { tripLabel } from "@/lib/trip-utils";
import { StatsTripDetailSheet } from "./StatsTripDetailSheet";

/**
 * The trip detail sheet and its preset/delete actions, shared by Stats and the
 * full trip history page (critique F16). Returns the opener for list rows, the
 * feedback banner and the sheet element to render.
 */
export function useTripDetailSheet(userTimezone?: string) {
  const t = useT();
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [tripPresetFormOpen, setTripPresetFormOpen] = useState(false);
  const [tripPresetLabel, setTripPresetLabel] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const { data: tripDetail } = useTrip(selectedTrip?.id ?? null);
  const deleteTrip = useDeleteTrip();
  const createTripPresetFromTrip = useCreateTripPresetFromTrip();

  const closeSelectedTrip = useCallback(() => {
    setTripPresetFormOpen(false);
    setTripPresetLabel("");
    setSelectedTrip(null);
  }, []);

  const openTrip = useCallback((trip: Trip) => {
    setFeedback(null);
    setTripPresetFormOpen(false);
    setTripPresetLabel(tripLabel(trip.startedAt).replace(/^Trajet /, ""));
    setSelectedTrip(trip);
  }, []);

  useEffect(() => {
    if (!selectedTrip) {
      return;
    }

    window.history.pushState({ sheet: true }, "");
    window.addEventListener("popstate", closeSelectedTrip);
    return () => window.removeEventListener("popstate", closeSelectedTrip);
  }, [selectedTrip, closeSelectedTrip]);

  const displayTrip = tripDetail ?? selectedTrip;
  const gpsPoints = displayTrip?.gpsPoints;
  const hasGpsTrack = Array.isArray(gpsPoints) && gpsPoints.length > 1;

  const handleSaveTripPreset = () => {
    if (!selectedTrip || !tripPresetLabel.trim()) {
      return;
    }

    setFeedback(null);
    createTripPresetFromTrip.mutate(
      {
        tripId: selectedTrip.id,
        label: tripPresetLabel.trim(),
      },
      {
        onSuccess: () => {
          setTripPresetFormOpen(false);
          closeSelectedTrip();
          setFeedback({ type: "success", message: t("stats.detail.presetCreated") });
        },
        onError: () => {
          setFeedback({ type: "error", message: t("stats.detail.presetError") });
        },
      },
    );
  };

  const feedbackBanner = feedback ? (
    <div
      role="status"
      className={`mx-6 mt-4 rounded-xl p-4 text-sm font-medium ${
        feedback.type === "success"
          ? "bg-primary/10 text-primary-light"
          : "bg-danger/10 text-danger"
      }`}
    >
      {feedback.message}
    </div>
  ) : null;

  const sheet = (
    <StatsTripDetailSheet
      selectedTrip={selectedTrip}
      displayTrip={displayTrip}
      hasGpsTrack={hasGpsTrack}
      gpsPoints={gpsPoints}
      userTimezone={userTimezone}
      tripPresetFormOpen={tripPresetFormOpen}
      tripPresetLabel={tripPresetLabel}
      isCreatingPreset={createTripPresetFromTrip.isPending}
      isDeletingTrip={deleteTrip.isPending}
      onClose={closeSelectedTrip}
      onTogglePresetForm={() => {
        setFeedback(null);
        setTripPresetFormOpen((open) => !open);
      }}
      onTripPresetLabelChange={setTripPresetLabel}
      onSaveTripPreset={handleSaveTripPreset}
      onCancelTripPreset={() => setTripPresetFormOpen(false)}
      onDeleteTrip={() => {
        if (!selectedTrip) {
          return;
        }
        deleteTrip.mutate(selectedTrip.id, { onSuccess: closeSelectedTrip });
      }}
    />
  );

  return { openTrip, feedbackBanner, sheet };
}
