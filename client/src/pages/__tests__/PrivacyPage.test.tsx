import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { I18nProvider } from "@/i18n/provider";
import { PrivacyPage } from "../PrivacyPage";

const session = vi.hoisted(() => ({ data: null as null | { user: { id: string } } }));

vi.mock("@/lib/auth", () => ({
  useSession: () => ({ data: session.data, isPending: false }),
}));

function renderAt(entries: string[]) {
  return render(
    <I18nProvider>
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <Routes>
          <Route path="/" element={<p>home</p>} />
          <Route path="/login" element={<p>login</p>} />
          <Route path="/profile" element={<p>profile</p>} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Routes>
      </MemoryRouter>
    </I18nProvider>,
  );
}

beforeEach(() => {
  localStorage.setItem("ecoride-locale", "fr");
  session.data = null;
});

describe("PrivacyPage back button (F31)", () => {
  it("returns to the page it was opened from", () => {
    session.data = { user: { id: "u1" } };
    renderAt(["/profile", "/privacy"]);
    // Only the first history entry carries the "default" key, like a cold page load.
    fireEvent.click(screen.getByRole("button", { name: "Retour" }));
    expect(screen.getByText("profile")).toBeTruthy();
  });

  it("goes to the login screen when opened directly while logged out", () => {
    renderAt(["/privacy"]);
    fireEvent.click(screen.getByRole("button", { name: "Retour" }));
    expect(screen.getByText("login")).toBeTruthy();
  });

  it("goes home when opened directly while logged in", () => {
    session.data = { user: { id: "u1" } };
    renderAt(["/privacy"]);
    fireEvent.click(screen.getByRole("button", { name: "Retour" }));
    expect(screen.getByText("home")).toBeTruthy();
  });
});

describe("PrivacyPage copy (F32, F53)", () => {
  it("names the third parties instead of claiming there are none", () => {
    renderAt(["/privacy"]);
    expect(screen.queryByText(/Aucune donnée n'est partagée avec des tiers/)).toBeNull();
    expect(screen.getByRole("heading", { name: "Services tiers" })).toBeTruthy();
    expect(screen.getByText(/CARTO/)).toBeTruthy();
    expect(screen.getByText(/data\.economie\.gouv\.fr/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Vélo Super73 (Bluetooth)" })).toBeTruthy();
  });

  it("sets text-wrap: pretty on the body lists", () => {
    renderAt(["/privacy"]);
    for (const list of screen.getAllByRole("list")) {
      expect(list.className).toContain("text-pretty");
    }
  });
});
