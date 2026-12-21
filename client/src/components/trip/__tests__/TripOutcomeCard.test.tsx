import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { TRIP_SAVED_CARD_MS, TripOutcomeCard, type TripOutcome } from "../TripOutcomeCard";
import { I18nProvider } from "@/i18n/provider";
import type { Trip } from "@ecoride/shared/types";

const trip = { distanceKm: 6.4, co2SavedKg: 1.04, moneySavedEur: 0.93 } as Trip;

const renderCard = (outcome: TripOutcome, onDismiss = vi.fn(), onSaveAnyway = vi.fn()) => {
  render(
    <I18nProvider>
      <TripOutcomeCard outcome={outcome} onDismiss={onDismiss} onSaveAnyway={onSaveAnyway} />
    </I18nProvider>,
  );
  return { onDismiss, onSaveAnyway };
};

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe("TripOutcomeCard", () => {
  it("shows the saved trip's km, CO₂ and money, then clears itself", () => {
    const { onDismiss } = renderCard({ kind: "saved", trip, newBadges: [] });
    const card = screen.getByTestId("trip-outcome");
    expect(card.textContent).toContain("6,4");
    expect(card.textContent).toContain("1,0");
    expect(card.textContent).toContain("0,93");
    expect(screen.queryByTestId("trip-outcome-badge")).toBeNull();

    act(() => vi.advanceTimersByTime(TRIP_SAVED_CARD_MS));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("names a new badge, and counts the others", () => {
    renderCard({ kind: "saved", trip, newBadges: ["first_trip", "km_100", "trips_10"] });
    expect(screen.getByTestId("trip-outcome-badge").textContent).toContain(
      "Nouveau badge : Premier trajet et 2 autres",
    );
  });

  it("keeps a too-short notice up until the rider acts on it", () => {
    const { onDismiss, onSaveAnyway } = renderCard({
      kind: "tooShort",
      distanceKm: 0.05,
      canSaveAnyway: true,
    });
    act(() => vi.advanceTimersByTime(TRIP_SAVED_CARD_MS * 3));
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Enregistrer quand même" }));
    expect(onSaveAnyway).toHaveBeenCalledOnce();
  });

  it("offers no save when there is nothing to save", () => {
    renderCard({ kind: "tooShort", distanceKm: 0, canSaveAnyway: false });
    expect(screen.queryByRole("button", { name: "Enregistrer quand même" })).toBeNull();
  });
});
