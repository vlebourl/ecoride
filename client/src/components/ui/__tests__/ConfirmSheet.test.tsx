import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConfirmSheet } from "../ConfirmSheet";
import { I18nProvider } from "@/i18n/provider";

function renderSheet(props: Partial<React.ComponentProps<typeof ConfirmSheet>> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <I18nProvider>
      <button type="button">Ouvrir</button>
      <ConfirmSheet
        open
        title="Vider le cache ?"
        confirmLabel="Vider"
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      >
        Les cartes seront re-téléchargées.
      </ConfirmSheet>
    </I18nProvider>,
  );
  return { onConfirm, onCancel };
}

describe("ConfirmSheet (critique F14)", () => {
  beforeEach(() => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("fr-FR");
  });
  afterEach(() => vi.restoreAllMocks());

  it("is a labelled modal dialog with focus on the safe action", () => {
    renderSheet();
    const dialog = screen.getByRole("dialog", { name: "Vider le cache ?" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Annuler" }));
  });

  it("cancels on Escape and on the cancel button, confirms on the confirm button", () => {
    const { onConfirm, onCancel } = renderSheet();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Vider" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("keeps Tab inside the sheet", () => {
    renderSheet();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Vider" }));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Tab" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Annuler" }));
  });

  it("renders nothing when closed", () => {
    renderSheet({ open: false });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
