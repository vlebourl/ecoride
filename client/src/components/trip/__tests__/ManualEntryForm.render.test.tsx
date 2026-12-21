import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ManualEntryForm, type ManualEntryFormProps } from "../ManualEntryForm";
import { I18nProvider } from "@/i18n/provider";

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
});

function renderForm(props: Partial<ManualEntryFormProps> = {}) {
  const base: ManualEntryFormProps = {
    manualKm: "",
    setManualKm: vi.fn(),
    manualMinutes: "",
    setManualMinutes: vi.fn(),
    manualPresetId: "custom",
    setManualPresetId: vi.fn(),
    manualStartedAt: "",
    setManualStartedAt: vi.fn(),
    onPresetChange: vi.fn(),
    tripPresets: [],
    onSubmit: vi.fn(),
    onCancel: vi.fn(),
    isSaving: false,
    saveError: "",
  };
  return render(
    <I18nProvider>
      <ManualEntryForm {...base} {...props} />
    </I18nProvider>,
  );
}

// Critique F43: the placeholder read as a value already entered, and a greyed
// Enregistrer said nothing about why.
describe("ManualEntryForm", () => {
  it("uses an example placeholder styled lighter than a typed value", () => {
    renderForm();
    const distance = screen.getByLabelText("Distance (km)");
    expect(distance.getAttribute("placeholder")).toBe("ex. 12,5");
    expect(distance.className).toContain("placeholder:font-normal");
    expect(distance.className).toContain("placeholder:text-text-dim");
  });

  it("explains why Enregistrer is disabled until a distance is entered", () => {
    renderForm();
    const save = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    const hint = screen.getByText("Indiquez une distance pour pouvoir enregistrer.");
    expect(save.getAttribute("aria-describedby")).toBe(hint.id);
  });

  it("drops the hint once a distance is there", () => {
    renderForm({ manualKm: "4.2" });
    const save = screen.getByRole("button", { name: "Enregistrer" }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    expect(save.getAttribute("aria-describedby")).toBeNull();
    expect(screen.queryByTestId("manual-save-hint")).toBeNull();
  });
});
