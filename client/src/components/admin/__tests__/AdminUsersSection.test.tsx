import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/i18n/provider";
import { AdminUsersSection } from "../AdminUsersSection";
import type { AdminStatsUser } from "@/hooks/queries";

const users: AdminStatsUser[] = [
  {
    id: "u1",
    name: "Ana",
    email: "ana@example.com",
    tripCount: 12,
    totalCo2: 34.56,
    createdAt: "2026-03-01T10:00:00Z",
    isAdmin: true,
    super73Enabled: false,
  },
  {
    id: "u2",
    name: "Bo",
    email: "bo@example.com",
    tripCount: 0,
    totalCo2: 0,
    createdAt: "2026-04-01T10:00:00Z",
    isAdmin: false,
    super73Enabled: true,
  },
];

beforeEach(() => {
  localStorage.setItem("ecoride-locale", "fr");
});

describe("AdminUsersSection portrait cards (F37)", () => {
  it("renders one card per user with every figure, CO₂ included", () => {
    render(
      <I18nProvider>
        <AdminUsersSection users={users} statsPending={false} onSelectUser={vi.fn()} />
      </I18nProvider>,
    );
    const cards = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]!).getByText("Trajets : 12")).toBeTruthy();
    expect(within(cards[0]!).getByText("34,6 kg CO₂")).toBeTruthy();
    expect(within(cards[1]!).getByText("0,0 kg CO₂")).toBeTruthy();
  });

  it("opens the user panel from a card", () => {
    const onSelectUser = vi.fn();
    render(
      <I18nProvider>
        <AdminUsersSection users={users} statsPending={false} onSelectUser={onSelectUser} />
      </I18nProvider>,
    );
    const cards = within(screen.getByRole("list")).getAllByRole("listitem");
    fireEvent.click(within(cards[1]!).getByRole("button"));
    expect(onSelectUser).toHaveBeenCalledWith(users[1]);
  });
});
