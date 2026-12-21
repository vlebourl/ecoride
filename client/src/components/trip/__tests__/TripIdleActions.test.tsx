import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TripIdleActions } from "../TripIdleActions";
import { I18nProvider } from "@/i18n/provider";

const connectMock = vi.fn();
const bike = vi.hoisted(() => ({ status: "disconnected" }));
vi.mock("@/hooks/useSuper73", () => ({
  useSuper73: () => ({
    status: bike.status,
    connect: connectMock,
    bikeState: { mode: "eco", assist: 2, light: false, region: "eu" },
    setLight: vi.fn(),
    flashLight: vi.fn().mockResolvedValue(undefined),
  }),
}));

function renderActions(props?: Partial<React.ComponentProps<typeof TripIdleActions>>) {
  const defaultProps: React.ComponentProps<typeof TripIdleActions> = {
    isSaving: false,
    destination: null,
    destinationLoading: false,
    onStart: vi.fn(),
    onOpenDestinationSearch: vi.fn(),
    onClearDestination: vi.fn(),
    onOpenManual: vi.fn(),
  };

  return {
    ...render(
      <I18nProvider>
        <TripIdleActions {...defaultProps} {...props} />
      </I18nProvider>,
    ),
    props: { ...defaultProps, ...props },
  };
}

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

describe("TripIdleActions", () => {
  it("opens destination search and manual entry from the idle state", () => {
    const { props } = renderActions();

    fireEvent.click(screen.getByRole("button", { name: "Ajouter une destination" }));
    fireEvent.click(screen.getByRole("button", { name: "Saisie manuelle" }));

    expect(props.onOpenDestinationSearch).toHaveBeenCalledOnce();
    expect(props.onOpenManual).toHaveBeenCalledOnce();
  });

  it("shows the selected destination row and clears it on request", () => {
    const { props } = renderActions({
      destination: { label: "Maison" },
      destinationLoading: true,
    });

    expect(screen.getByText("Maison")).toBeTruthy();
    expect(screen.getByText("Recherche…")).toBeTruthy();

    // Its own label and a 44 px target, on the app's tokens rather than a light
    // blue chip from another palette (critique F18).
    const clear = screen.getByRole("button", { name: "Retirer la destination" });
    expect(clear.className).toContain("h-11");
    expect(clear.className).toContain("w-11");
    expect(screen.getByTestId("destination-chip").className).not.toMatch(/blue-/);
    fireEvent.click(clear);

    expect(props.onClearDestination).toHaveBeenCalledOnce();
  });

  // The bike could only be connected once a trip was running.
  it("lets the rider connect the Super73 before starting the trip", () => {
    renderActions({ super73Enabled: true });

    fireEvent.click(screen.getByRole("button", { name: /super73/i }));

    expect(connectMock).toHaveBeenCalledOnce();
  });

  it("shows no Super73 button for riders without access", () => {
    renderActions({ super73Enabled: false });

    expect(screen.queryByRole("button", { name: /super73/i })).toBeNull();
  });

  // Critique F39: the idle light controls were bare icons in the page header.
  it("puts labelled headlight and flash buttons with the actions when the bike is connected", () => {
    bike.status = "connected";
    renderActions({ showLights: true });
    bike.status = "disconnected";
    const row = screen.getByTestId("idle-light-row");
    expect(row.textContent).toContain("Phare");
    expect(row.textContent).toContain("Appel");
    expect(screen.getByRole("button", { name: "Allumer le phare" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Appel de phares" })).toBeTruthy();
  });

  it("leaves the light row out when no bike is connected", () => {
    renderActions();
    expect(screen.queryByTestId("idle-light-row")).toBeNull();
  });
});
