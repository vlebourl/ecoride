import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { AdminUserDrawer } from "../AdminUserDrawer";
import type { AdminStatsUser } from "@/hooks/queries";

const user: AdminStatsUser = {
  id: "u2",
  name: "Bo",
  email: "bo@example.com",
  tripCount: 3,
  totalCo2: 1.2,
  createdAt: "2026-04-01T10:00:00Z",
  isAdmin: false,
  super73Enabled: false,
};

beforeEach(() => {
  localStorage.setItem("ecoride-locale", "fr");
});

function renderDrawer(onDeleteUser = vi.fn()) {
  const confirmSpy = vi.spyOn(window, "confirm");
  render(
    <I18nProvider>
      <AdminUserDrawer
        selectedUser={user}
        currentUserId="u1"
        userActionBusy={false}
        onClose={vi.fn()}
        onGrantAdmin={vi.fn()}
        onRevokeAdmin={vi.fn()}
        onGrantSuper73Access={vi.fn()}
        onRevokeSuper73Access={vi.fn()}
        onDeleteUser={onDeleteUser}
      />
    </I18nProvider>,
  );
  return { onDeleteUser, confirmSpy };
}

describe("AdminUserDrawer delete", () => {
  it("confirms in an in-app sheet, not window.confirm", () => {
    const { onDeleteUser, confirmSpy } = renderDrawer();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer l'utilisateur" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onDeleteUser).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    expect(onDeleteUser).toHaveBeenCalledWith(user);
  });
});
