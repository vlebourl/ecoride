import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { NotificationSection } from "../NotificationSection";

const mutate = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/queries", () => ({
  useAdminNotifications: () => ({ data: [], isPending: false }),
  useSendAdminNotification: () => ({ mutate, isPending: false, isError: false }),
}));

const users = [
  { id: "u1", name: "Ana", email: "ana@example.com" },
  { id: "u2", name: "Bo", email: "bo@example.com" },
];

beforeEach(() => {
  localStorage.setItem("ecoride-locale", "fr");
  mutate.mockReset();
});

function renderSection() {
  render(
    <I18nProvider>
      <NotificationSection users={users} />
    </I18nProvider>,
  );
  fireEvent.change(screen.getByLabelText("Titre de la notification"), {
    target: { value: "Hello" },
  });
  fireEvent.change(screen.getByLabelText("Contenu de la notification..."), {
    target: { value: "Body" },
  });
}

describe("NotificationSection targets (F36)", () => {
  it("does not target every user by default", () => {
    renderSection();
    const all = screen.getByRole("checkbox", { name: "Envoyer à tous les utilisateurs" });
    expect((all as HTMLInputElement).checked).toBe(false);
    expect((screen.getByRole("button", { name: /Envoyer$/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("sends to the ticked users only", () => {
    renderSection();
    fireEvent.click(screen.getByRole("checkbox", { name: "Bo" }));
    fireEvent.click(screen.getByRole("button", { name: /Envoyer$/ }));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ userIds: ["u2"] }),
      expect.anything(),
    );
  });

  it("sends to everyone only after the box is ticked", () => {
    renderSection();
    fireEvent.click(screen.getByRole("checkbox", { name: "Envoyer à tous les utilisateurs" }));
    fireEvent.click(screen.getByRole("button", { name: /Envoyer$/ }));
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ userIds: undefined }),
      expect.anything(),
    );
  });
});
